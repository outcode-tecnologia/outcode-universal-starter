import { describe, expect, it } from 'bun:test';
import { z } from 'zod';
import {
  AIGuardrailError,
  AIOutputValidationError,
  type AIUsageEvent,
  createAIClient,
  runWithGuardrails,
} from './index';

describe('@outcode/ai', () => {
  it('mantém compatibilidade de complete() e reporta uso via onUsage', async () => {
    const usages: AIUsageEvent[] = [];
    let capturedMaxTokens: number | undefined;

    const client = createAIClient({
      defaultModel: 'openai/gpt-4o-mini',
      defaultMaxTokens: 512,
      onUsage: (event) => {
        usages.push(event);
      },
      client: {
        chat: {
          completions: {
            create: async (params) => {
              capturedMaxTokens = params.max_tokens ?? undefined;
              return {
                choices: [{ message: { content: '  Resposta validada  ' } }],
                usage: {
                  prompt_tokens: 12,
                  completion_tokens: 8,
                  total_tokens: 20,
                },
              };
            },
          },
        },
      },
    });

    const output = await client.complete('Olá', 'Seja breve');

    expect(output).toBe('Resposta validada');
    expect(capturedMaxTokens).toBe(512);
    expect(usages).toHaveLength(1);
    expect(usages[0]?.model).toBe('openai/gpt-4o-mini');
    expect(usages[0]?.totalTokens).toBe(20);
  });

  it('retorna string vazia quando o modelo devolve conteúdo nulo e aborta por timeoutMs', async () => {
    const emptyClient = createAIClient({
      client: {
        chat: {
          completions: {
            create: async () => ({
              choices: [{ message: { content: null } }],
            }),
          },
        },
      },
    });
    expect(await emptyClient.complete('Teste vazio')).toBe('');

    const slowClient = createAIClient({
      timeoutMs: 20,
      client: {
        chat: {
          completions: {
            create: async (_params, options) =>
              new Promise((_resolve, reject) => {
                options?.signal?.addEventListener('abort', () => {
                  reject(new Error('ABORTED_BY_TIMEOUT'));
                });
              }),
          },
        },
      },
    });
    await expect(slowClient.complete('Teste lento')).rejects.toThrow('ABORTED_BY_TIMEOUT');
  });

  it('valida saída estruturada com Zod em completeStructured() inclusive com markdown fences', async () => {
    const schema = z.object({
      priority: z.enum(['low', 'high']),
      summary: z.string().min(1),
    });

    const client = createAIClient({
      client: {
        chat: {
          completions: {
            create: async () => ({
              choices: [
                {
                  message: {
                    content: '```json\n{"priority":"high","summary":"Revisar auth"}\n```',
                  },
                },
              ],
            }),
          },
        },
      },
    });

    const result = await client.completeStructured(schema, 'Classifique a tarefa');
    expect(result).toEqual({ priority: 'high', summary: 'Revisar auth' });
  });

  it('lança AIOutputValidationError quando a resposta não atende ao schema Zod', async () => {
    const schema = z.object({
      count: z.number().int().positive(),
    });

    const client = createAIClient({
      client: {
        chat: {
          completions: {
            create: async () => ({
              choices: [{ message: { content: '{"count":-5}' } }],
            }),
          },
        },
      },
    });

    await expect(client.completeStructured(schema, 'Retorne count')).rejects.toBeInstanceOf(
      AIOutputValidationError,
    );
  });

  it('runWithGuardrails conclui normalmente quando done=true dentro dos limites', async () => {
    const result = await runWithGuardrails({
      maxSteps: 3,
      maxTotalTokens: 100,
      timeoutMs: 2000,
      step: async ({ step }) => ({
        done: step === 2,
        state: { step },
        tokensUsed: 25,
      }),
    });

    expect(result.state).toEqual({ step: 2 });
    expect(result.stepsExecuted).toBe(2);
    expect(result.totalTokens).toBe(50);
  });

  it('runWithGuardrails bloqueia loop infinito ao atingir maxSteps', async () => {
    let caught: unknown;

    try {
      await runWithGuardrails({
        maxSteps: 2,
        step: async ({ step }) => ({
          done: false,
          state: step,
          tokensUsed: 10,
        }),
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(AIGuardrailError);
    expect((caught as AIGuardrailError).code).toBe('MAX_STEPS_EXCEEDED');
  });

  it('runWithGuardrails bloqueia execução quando orçamento de tokens é excedido', async () => {
    let caught: unknown;

    try {
      await runWithGuardrails({
        maxSteps: 5,
        maxTotalTokens: 30,
        step: async ({ step }) => ({
          done: false,
          state: step,
          tokensUsed: 20,
        }),
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(AIGuardrailError);
    expect((caught as AIGuardrailError).code).toBe('TOKEN_BUDGET_EXCEEDED');
  });

  it('runWithGuardrails aborta por timeout quando excede timeoutMs', async () => {
    let caught: unknown;

    try {
      await runWithGuardrails({
        maxSteps: 5,
        timeoutMs: 25,
        step: async () => {
          await new Promise((resolve) => setTimeout(resolve, 80));
          return { done: false, state: null };
        },
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(AIGuardrailError);
    expect((caught as AIGuardrailError).code).toBe('TIMEOUT');
  });
});
