/**
 * The AI providers better-vault can talk to. Shared by the browser (settings,
 * model picker) and the server (model factory). To add a provider, add it
 * here and handle it in `lib/ai/providers.ts` and `lib/ai/list-models.ts`,
 * with its mark in `lib/ai/provider-icons.ts`.
 */
export const providerIds = [
  "openai",
  "anthropic",
  "google",
  "opencode",
  "ollama",
  "lmstudio",
  "deepseek",
  "openrouter",
  "vercel",
  "kimi",
  "mistral",
  "xai",
  "perplexity",
  "qwen",
  "minimax",
  "nvidia",
  "huggingface",
  "elevenlabs",
  "bettervault",
] as const;

export type ProviderId = (typeof providerIds)[number];

/**
 * How much a model thinks before it answers: the AI SDK's `reasoning` call
 * option, which each provider maps to its own setting. `provider-default`
 * sends nothing and lets the provider decide.
 */
export const efforts = [
  "provider-default",
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;

export type Effort = (typeof efforts)[number];

export interface ProviderInfo {
  id: ProviderId;
  /**
   * "chat" providers write text (chat, Studio). "audio" providers only speak:
   * they never appear in the model picker and are used by audio tools.
   */
  kind: "chat" | "audio";
  /** Brand name, shown as is in every language. */
  name: string;
  /** Runs on the user's machine (no key, has a base URL). */
  local: boolean;
  needsKey: boolean;
  defaultBaseURL?: string;
  /** Has a built-in web search tool, so Web mode can be used. */
  webSearch: boolean;
  /** Where to create an API key. */
  keyUrl?: string;
  /**
   * Shown before the provider's own model list has been fetched. Taken from
   * the model id unions in the installed `@ai-sdk/*` packages.
   */
  suggestedModels: readonly string[];
  /** How much source text, in characters, to send as context by default. */
  contextChars: number;
  /**
   * A typical context window of its models, in tokens, for the usage ring
   * until the provider's model list gives the real one.
   */
  contextTokens: number;
  /**
   * Models that draw pictures (infographics), best first, from the image
   * model id unions in the installed `@ai-sdk/*` packages. Empty when the
   * provider has none.
   */
  imageModels: readonly string[];
  /** The effort levels its models accept, `provider-default` first. Empty when it has none. */
  efforts: readonly Effort[];
}

/** Providers whose models chat and write: the ones in the model picker. */
export const chatProviderIds = [
  "openai",
  "anthropic",
  "google",
  "opencode",
  "ollama",
  "lmstudio",
  "deepseek",
  "openrouter",
  "vercel",
  "kimi",
  "mistral",
  "xai",
  "perplexity",
  "qwen",
  "minimax",
  "nvidia",
  "huggingface",
  "bettervault",
] as const satisfies readonly ProviderId[];

/** Providers that turn text into speech (audio overviews). */
export const speechProviderIds = ["elevenlabs"] as const satisfies readonly ProviderId[];
export type SpeechProviderId = (typeof speechProviderIds)[number];

/** Providers with image models. */
export const imageProviderIds = ["openai", "google"] as const satisfies readonly ProviderId[];
export type ImageProviderId = (typeof imageProviderIds)[number];

export const providers: Record<ProviderId, ProviderInfo> = {
  openai: {
    id: "openai",
    kind: "chat",
    name: "OpenAI",
    local: false,
    needsKey: true,
    webSearch: true,
    keyUrl: "https://platform.openai.com/api-keys",
    suggestedModels: ["gpt-6.1-sol", "gpt-6-sol", "gpt-6-luna", "gpt-5.5", "gpt-5.4-mini"],
    contextChars: 400_000,
    contextTokens: 400_000,
    imageModels: [
      "gpt-image-2",
      "gpt-image-2.5-sunburst",
      "gpt-image-2.5-flare",
      "gpt-image-1.5",
      "gpt-image-1",
      "gpt-image-1-mini",
      "chatgpt-image-latest",
    ],
    efforts: ["provider-default", "none", "minimal", "low", "medium", "high", "xhigh", "max"],
  },
  anthropic: {
    id: "anthropic",
    kind: "chat",
    name: "Anthropic",
    local: false,
    needsKey: true,
    webSearch: true,
    keyUrl: "https://console.anthropic.com/settings/keys",
    suggestedModels: [
      "claude-opus-5-5",
      "claude-sonnet-5-5",
      "claude-haiku-5-5",
      "claude-fable-5-1",
    ],
    contextChars: 400_000,
    contextTokens: 200_000,
    imageModels: [],
    efforts: ["provider-default", "low", "medium", "high", "xhigh", "max"],
  },
  bettervault: {
    id: "bettervault",
    kind: "chat",
    // A brand name like the others: the subscription's own AI.
    name: "Better Vault",
    local: false,
    // The "key" is the signed-in account's session token, set by signing in;
    // the user's own provider keys never go to Better Vault.
    needsKey: true,
    webSearch: true,
    suggestedModels: ["better-vault"],
    // Kept under 100K tokens a question, where the model is cheapest, so credits last.
    contextChars: 240_000,
    contextTokens: 1_000_000,
    imageModels: [],
    efforts: ["provider-default", "low", "medium", "high"],
  },
  google: {
    id: "google",
    kind: "chat",
    name: "Google Gemini",
    local: false,
    needsKey: true,
    webSearch: true,
    keyUrl: "https://aistudio.google.com/apikey",
    suggestedModels: [
      "gemini-4-argon",
      "gemini-3.8-flash",
      "gemini-pro-latest",
      "gemini-flash-latest",
    ],
    contextChars: 400_000,
    contextTokens: 1_048_576,
    imageModels: [
      "gemini-3-pro-image-preview",
      "gemini-nano-banana-2.1",
      "gemini-3.1-flash-image-preview",
      "gemini-2.5-flash-image",
    ],
    efforts: ["provider-default", "none", "minimal", "low", "medium", "high"],
  },
  opencode: {
    id: "opencode",
    kind: "chat",
    name: "OpenCode",
    local: false,
    needsKey: true,
    // The plan: Zen (pay as you go) or Go (monthly). See lib/ai/opencode.ts.
    defaultBaseURL: "https://opencode.ai/inference",
    webSearch: false,
    keyUrl: "https://opencode.ai/auth",
    // Taken from OpenCode's model list (https://opencode.ai/inference/v1/models).
    suggestedModels: ["claude-sonnet-5-5", "gpt-6-luna", "gemini-3.8-flash", "deepseek-v4.1-flash"],
    contextChars: 300_000,
    contextTokens: 200_000,
    imageModels: [],
    efforts: ["provider-default", "none", "low", "medium", "high"],
  },
  ollama: {
    id: "ollama",
    kind: "chat",
    name: "Ollama",
    local: true,
    needsKey: false,
    defaultBaseURL: "http://localhost:11434",
    webSearch: false,
    suggestedModels: [],
    contextChars: 12_000,
    contextTokens: 8_192,
    imageModels: [],
    efforts: ["provider-default", "none", "low", "medium", "high"],
  },
  lmstudio: {
    id: "lmstudio",
    kind: "chat",
    name: "LM Studio",
    local: true,
    needsKey: false,
    defaultBaseURL: "http://localhost:1234",
    webSearch: false,
    suggestedModels: [],
    contextChars: 12_000,
    contextTokens: 8_192,
    imageModels: [],
    efforts: ["provider-default", "none", "low", "medium", "high"],
  },
  deepseek: {
    id: "deepseek",
    kind: "chat",
    name: "DeepSeek",
    local: false,
    needsKey: true,
    // DeepSeek has no built-in web search tool, so Web mode stays off.
    webSearch: false,
    keyUrl: "https://platform.deepseek.com/api_keys",
    // From the model id union in the installed @ai-sdk/deepseek.
    suggestedModels: ["deepseek-v4-pro", "deepseek-v4-flash"],
    contextChars: 400_000,
    contextTokens: 128_000,
    imageModels: [],
    // DeepSeek V4 thinks at high or max; the SDK maps the other levels onto those.
    efforts: ["provider-default", "none", "low", "high", "max"],
  },
  openrouter: {
    id: "openrouter",
    kind: "chat",
    name: "OpenRouter",
    local: false,
    needsKey: true,
    // OpenRouter's web plugin searches through a third party, so Web mode stays off (decision 3).
    webSearch: false,
    keyUrl: "https://openrouter.ai/settings/keys",
    // From OpenRouter's model list (https://openrouter.ai/api/v1/models).
    suggestedModels: [
      "anthropic/claude-sonnet-5.5",
      "openai/gpt-6.2-sol",
      "google/gemini-4-neon",
      "moonshotai/kimi-k3.1-pro",
      "deepseek/deepseek-v4-pro",
    ],
    contextChars: 400_000,
    contextTokens: 200_000,
    imageModels: [],
    efforts: ["provider-default", "none", "minimal", "low", "medium", "high"],
  },
  vercel: {
    id: "vercel",
    kind: "chat",
    name: "Vercel AI Gateway",
    local: false,
    needsKey: true,
    // The gateway's own search tools go to third parties, so Web mode stays off (decision 3).
    webSearch: false,
    keyUrl: "https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fai-gateway%2Fapi-keys",
    // From the gateway's model list (https://ai-gateway.vercel.sh/v1/models).
    suggestedModels: [
      "anthropic/claude-sonnet-5.6",
      "openai/gpt-6.2-sol",
      "google/gemini-4-neon",
      "moonshotai/kimi-k3.1-pro",
      "deepseek/deepseek-v4.1-flash-1214",
    ],
    contextChars: 400_000,
    contextTokens: 200_000,
    imageModels: [],
    efforts: ["provider-default", "none", "minimal", "low", "medium", "high"],
  },
  kimi: {
    id: "kimi",
    kind: "chat",
    name: "Kimi",
    local: false,
    needsKey: true,
    // Kimi's $web_search runs on Moonshot's side but isn't an AI SDK tool; Web mode stays off.
    webSearch: false,
    keyUrl: "https://platform.kimi.ai/console/api-keys",
    // From the model id union in the installed @ai-sdk/moonshotai.
    suggestedModels: ["kimi-k3.1-pro", "kimi-k3", "kimi-k2.7-code", "kimi-k3.1-pro-highspeed"],
    contextChars: 400_000,
    contextTokens: 256_000,
    imageModels: [],
    efforts: ["provider-default", "none", "low", "medium", "high"],
  },
  mistral: {
    id: "mistral",
    kind: "chat",
    name: "Mistral",
    local: false,
    needsKey: true,
    // Mistral's web search is for its agents and isn't an AI SDK tool; Web mode stays off.
    webSearch: false,
    keyUrl: "https://console.mistral.ai/api-keys",
    // From the model id union in the installed @ai-sdk/mistral.
    suggestedModels: [
      "mistral-large-latest",
      "mistral-medium-latest",
      "mistral-small-latest",
      "magistral-medium-latest",
    ],
    contextChars: 256_000,
    contextTokens: 128_000,
    imageModels: [],
    efforts: ["provider-default", "none", "low", "medium", "high", "max"],
  },
  xai: {
    id: "xai",
    kind: "chat",
    name: "xAI (Grok)",
    local: false,
    needsKey: true,
    webSearch: true,
    keyUrl: "https://console.x.ai",
    // From the model id union in the installed @ai-sdk/xai.
    suggestedModels: [
      "grok-4.7",
      "grok-4.6",
      "grok-4-1-fast-reasoning",
      "grok-4-1-fast-non-reasoning",
    ],
    contextChars: 400_000,
    contextTokens: 256_000,
    imageModels: [],
    efforts: ["provider-default", "low", "medium", "high", "xhigh"],
  },
  perplexity: {
    id: "perplexity",
    kind: "chat",
    name: "Perplexity",
    local: false,
    needsKey: true,
    // Searches only when Web mode asks it to (webSearchOptions in providers.ts).
    webSearch: true,
    keyUrl: "https://www.perplexity.ai/settings/api",
    // The presets in @ai-sdk/perplexity always search, so Sources mode could not keep to the sources.
    suggestedModels: ["perplexity/sonar"],
    contextChars: 256_000,
    contextTokens: 128_000,
    imageModels: [],
    efforts: ["provider-default", "low", "medium", "high", "xhigh"],
  },
  qwen: {
    id: "qwen",
    kind: "chat",
    name: "Qwen",
    local: false,
    needsKey: true,
    // Its search isn't an AI SDK tool; Web mode stays off.
    webSearch: false,
    keyUrl: "https://modelstudio.console.alibabacloud.com/?tab=playground#/api-key",
    // From the model id union in the installed @ai-sdk/alibaba.
    suggestedModels: ["qwen3.8-max", "qwen3.7-plus", "qwen3.8-flash", "qwen3-coder-plus"],
    contextChars: 256_000,
    contextTokens: 128_000,
    imageModels: [],
    efforts: ["provider-default", "none", "low", "medium", "high"],
  },
  minimax: {
    id: "minimax",
    kind: "chat",
    name: "MiniMax",
    local: false,
    needsKey: true,
    webSearch: false,
    keyUrl: "https://platform.minimax.io/user-center/basic-information/interface-key",
    // From the model id union in the installed @ai-sdk/minimax.
    suggestedModels: ["minimax-m3", "minimax-m3.1-flash", "minimax-m2.7", "minimax-m2.7-highspeed"],
    contextChars: 400_000,
    contextTokens: 200_000,
    imageModels: [],
    efforts: ["provider-default", "none", "low", "medium", "high", "xhigh", "max"],
  },
  nvidia: {
    id: "nvidia",
    kind: "chat",
    name: "NVIDIA",
    local: false,
    needsKey: true,
    webSearch: false,
    keyUrl: "https://build.nvidia.com/settings/api-keys",
    // From NVIDIA's model list (https://integrate.api.nvidia.com/v1/models).
    suggestedModels: [
      "nvidia/nemotron-3-ultra-550b-a55b",
      "nvidia/nemotron-3.5-lightning-30b-a3b",
      "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
    ],
    contextChars: 256_000,
    contextTokens: 128_000,
    imageModels: [],
    efforts: [],
  },
  huggingface: {
    id: "huggingface",
    kind: "chat",
    name: "Hugging Face",
    local: false,
    needsKey: true,
    webSearch: false,
    keyUrl: "https://huggingface.co/settings/tokens",
    // From Hugging Face's model list (https://router.huggingface.co/v1/models).
    suggestedModels: [
      "meta-llama/Llama-3.3-70B-Instruct",
      "Qwen/Qwen3.8-27B",
      "deepseek-ai/DeepSeek-V4.1-Flash",
      "openai/gpt-oss-120b",
    ],
    contextChars: 256_000,
    contextTokens: 128_000,
    imageModels: [],
    efforts: [],
  },
  elevenlabs: {
    id: "elevenlabs",
    kind: "audio",
    name: "ElevenLabs",
    local: false,
    needsKey: true,
    webSearch: false,
    keyUrl: "https://elevenlabs.io/app/settings/api-keys",
    // Speech models, from the model id union in the installed @ai-sdk/elevenlabs.
    suggestedModels: ["eleven_v3", "eleven_v4"],
    contextChars: 0,
    contextTokens: 0,
    imageModels: [],
    efforts: [],
  },
};

export function isProviderId(value: unknown): value is ProviderId {
  return typeof value === "string" && (providerIds as readonly string[]).includes(value);
}

/** Which model a request goes to. */
export interface ModelRef {
  provider: ProviderId;
  modelId: string;
}

/** What the server needs to reach a provider. Sent with each request, never stored server-side. */
export interface ProviderCredentials {
  apiKey?: string;
  baseURL?: string;
  /**
   * OpenAI only: use the ChatGPT account signed in on this server (its plan
   * pays) instead of an API key. The tokens never leave the server.
   */
  chatgpt?: boolean;
}

/** `provider:modelId`. Model ids can contain colons (e.g. `llama3.2:3b`), provider ids cannot. */
export function modelKey(ref: ModelRef): string {
  return `${ref.provider}:${ref.modelId}`;
}

export function parseModelKey(key: string): ModelRef | null {
  const at = key.indexOf(":");
  if (at <= 0) return null;
  const provider = key.slice(0, at);
  const modelId = key.slice(at + 1);
  return isProviderId(provider) && modelId ? { provider, modelId } : null;
}
