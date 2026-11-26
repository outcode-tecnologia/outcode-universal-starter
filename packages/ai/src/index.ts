import OpenAI from 'openai';
import type { z } from 'zod';

export interface AIUsageEvent {
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
}

export interface OpenAIChatCompletionParams {
  model: string;
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[];
  max_tokens?: number;
  temperature?: number;
  response_format?: { type: 'json_object' };
}

export interface OpenAIChatCompletionResponse {
  choices: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export interface OpenAIChatClient {
  chat: {
    completions: {
      create(
        params: OpenAIChatCompletionParams,
        options?: { signal?: AbortSignal },
      ): Promise<OpenAIChatCompletionResponse>;
    };
  };
}

export interface AIClientConfig {
  baseURL?: string;
  apiKey?: string;
  defaultModel?: string;
  timeoutMs?: number;
  maxRetries?: number;
  defaultMaxTokens?: number;
  onUsage?: (event: AIUsageEvent) => void | Promise<void>;
  client?: OpenAIChatClient;
}

export interface AICompletionOptions {
  systemPrompt?: string;
  model?: string;
  maxTokens?: number;
  timeoutMs?: number;
  temperature?: number;
}

export interface AIClient {
  complete(
    prompt: string,
    systemPrompt?: string,
    model?: string,
    options?: Omit<AICompletionOptions, 'systemPrompt' | 'model'>,
  ): Promise<string>;
  completeStructured<TSchema extends z.ZodTypeAny>(
    schema: TSchema,
    prompt: string,
    options?: AICompletionOptions,
  ): Promise<z.infer<TSchema>>;
}

export type AIGuardrailErrorCode =
  | 'INVALID_CONFIG'
  | 'MAX_STEPS_EXCEEDED'
  | 'TOKEN_BUDGET_EXCEEDED'
  | 'TIMEOUT';

export class AIGuardrailError extends Error {
  constructor(
    public readonly code: AIGuardrailErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AIGuardrailError';
  }
}

export class AIOutputValidationError extends Error {
  constructor(
    message: string,
    public readonly rawOutput: string,
  ) {
    super(message);
    this.name = 'AIOutputValidationError';
  }
}

export interface AIGuardrailStepResult<TState> {
  done: boolean;
  state: TState;
  tokensUsed?: number;
}

export interface AIGuardrailOptions<TState> {
  maxSteps: number;
  maxTotalTokens?: number;
  timeoutMs?: number;
  onStep?: (stepIndex: number, state: TState) => void | Promise<void>;
  step: (context: {
    step: number;
    remainingSteps: number;
    signal: AbortSignal;
  }) => Promise<AIGuardrailStepResult<TState>>;
}

export interface AIGuardrailResult<TState> {
  state: TState;
  stepsExecuted: number;
  totalTokens: number;
}

const DEFAULT_BASE_URL = 'http://localhost:4000/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_MAX_TOKENS = 2048;

function extractJsonPayload(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fencedMatch?.[1]?.trim() ?? trimmed;
}

/**
 * Cria um cliente abstrato compatível com OpenAI SDK para roteamento
 * transparente via LiteLLM, OpenRouter ou provedores compatíveis,
 * com timeouts, limites de tokens, telemetria de uso e saída estruturada Zod.
 */
export function createAIClient(config: AIClientConfig = {}): AIClient {
  const baseURL = config.baseURL ?? process.env.AI_BASE_URL ?? DEFAULT_BASE_URL;
  const apiKey = config.apiKey ?? process.env.AI_API_KEY ?? '';
  const defaultModel = config.defaultModel ?? process.env.AI_DEFAULT_MODEL ?? DEFAULT_MODEL;
  const defaultTimeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = config.maxRetries ?? DEFAULT_MAX_RETRIES;
  const defaultMaxTokens = config.defaultMaxTokens ?? DEFAULT_MAX_TOKENS;

  const client: OpenAIChatClient =
    config.client ??
    (new OpenAI({
      baseURL,
      apiKey,
      timeout: defaultTimeoutMs,
      maxRetries,
    }) as unknown as OpenAIChatClient);

  async function executeCompletion(
    prompt: string,
    options: AICompletionOptions & { responseFormat?: { type: 'json_object' } },
  ): Promise<string> {
    const model = options.model ?? defaultModel;
    const timeoutMs = options.timeoutMs ?? defaultTimeoutMs;
    const maxTokens = options.maxTokens ?? defaultMaxTokens;
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [];

    if (options.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt });
    }
    messages.push({ role: 'user', content: prompt });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const startedAt = Date.now();

    try {
      const response = await client.chat.completions.create(
        {
          model,
          messages,
          max_tokens: maxTokens,
          ...(options.temperature !== undefined ? { temperature: options.temperature } : {}),
          ...(options.responseFormat ? { response_format: options.responseFormat } : {}),
        },
        { signal: controller.signal },
      );

      if (config.onUsage && response.usage) {
        await config.onUsage({
          model,
          promptTokens: response.usage.prompt_tokens ?? 0,
          completionTokens: response.usage.completion_tokens ?? 0,
          totalTokens: response.usage.total_tokens ?? 0,
          latencyMs: Date.now() - startedAt,
        });
      }

      const content = response.choices[0]?.message?.content;
      return content?.trim() ?? '';
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async complete(prompt, systemPrompt, model, options) {
      return executeCompletion(prompt, {
        ...options,
        systemPrompt,
        model,
      });
    },

    async completeStructured<TSchema extends z.ZodTypeAny>(
      schema: TSchema,
      prompt: string,
      options: AICompletionOptions = {},
    ): Promise<z.infer<TSchema>> {
      const systemInstruction = options.systemPrompt
        ? `${options.systemPrompt}\nResponda exclusivamente com um JSON válido.`
        : 'Responda exclusivamente com um JSON válido.';

      const raw = await executeCompletion(prompt, {
        ...options,
        systemPrompt: systemInstruction,
        responseFormat: { type: 'json_object' },
      });

      const normalized = extractJsonPayload(raw);

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(normalized);
      } catch {
        throw new AIOutputValidationError('A resposta do modelo não é um JSON válido.', raw);
      }

      const validation = schema.safeParse(parsedJson);
      if (!validation.success) {
        throw new AIOutputValidationError(
          `A resposta do modelo falhou na validação Zod: ${validation.error.message}`,
          raw,
        );
      }

      return validation.data;
    },
  };
}

/**
 * Executa workflows agentic em runtime impondo limites determinísticos
 * de passos (anti-loop), orçamento de tokens e timeout total.
 */
export async function runWithGuardrails<TState>(
  options: AIGuardrailOptions<TState>,
): Promise<AIGuardrailResult<TState>> {
  if (!Number.isInteger(options.maxSteps) || options.maxSteps < 1) {
    throw new AIGuardrailError('INVALID_CONFIG', 'maxSteps deve ser um inteiro >= 1.');
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;

  const timeoutPromise =
    timeoutMs !== undefined
      ? new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            timedOut = true;
            controller.abort();
            reject(
              new AIGuardrailError(
                'TIMEOUT',
                `Execução agentic excedeu o limite de ${timeoutMs}ms.`,
              ),
            );
          }, timeoutMs);
        })
      : null;

  let totalTokens = 0;

  try {
    for (let step = 1; step <= options.maxSteps; step++) {
      if (timedOut) {
        throw new AIGuardrailError(
          'TIMEOUT',
          `Execução agentic excedeu o limite de ${timeoutMs}ms.`,
        );
      }

      const stepPromise = options.step({
        step,
        remainingSteps: options.maxSteps - step,
        signal: controller.signal,
      });

      const result = timeoutPromise
        ? await Promise.race([stepPromise, timeoutPromise])
        : await stepPromise;

      totalTokens += result.tokensUsed ?? 0;

      if (options.maxTotalTokens !== undefined && totalTokens > options.maxTotalTokens) {
        throw new AIGuardrailError(
          'TOKEN_BUDGET_EXCEEDED',
          `Orçamento de tokens excedido (${totalTokens} > ${options.maxTotalTokens}).`,
        );
      }

      if (options.onStep) {
        await options.onStep(step, result.state);
      }

      if (result.done) {
        return {
          state: result.state,
          stepsExecuted: step,
          totalTokens,
        };
      }
    }

    throw new AIGuardrailError(
      'MAX_STEPS_EXCEEDED',
      `Execução atingiu o limite máximo de ${options.maxSteps} passos sem conclusão (anti-loop).`,
    );
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}
