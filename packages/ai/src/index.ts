import OpenAI from 'openai';

export interface AIClientConfig {
  baseURL?: string;
  apiKey?: string;
  defaultModel?: string;
}

export interface AIClient {
  complete(prompt: string, systemPrompt?: string, model?: string): Promise<string>;
}

const DEFAULT_BASE_URL = 'http://localhost:4000/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';

/**
 * Cria um cliente abstrato compatível com OpenAI SDK para roteamento
 * transparente via LiteLLM, OpenRouter ou provedores compatíveis.
 */
export function createAIClient(config: AIClientConfig = {}): AIClient {
  const baseURL = config.baseURL ?? process.env.AI_BASE_URL ?? DEFAULT_BASE_URL;
  const apiKey = config.apiKey ?? process.env.AI_API_KEY ?? '';
  const defaultModel = config.defaultModel ?? process.env.AI_DEFAULT_MODEL ?? DEFAULT_MODEL;

  const client = new OpenAI({
    baseURL,
    apiKey,
  });

  return {
    async complete(prompt: string, systemPrompt?: string, model?: string): Promise<string> {
      const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [];

      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }
      messages.push({ role: 'user', content: prompt });

      const response = await client.chat.completions.create({
        model: model ?? defaultModel,
        messages,
      });

      const content = response.choices[0]?.message?.content;
      return content?.trim() ?? '';
    },
  };
}
