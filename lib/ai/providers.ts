import { createAlibaba } from "@ai-sdk/alibaba";
import { createAnthropic } from "@ai-sdk/anthropic";
import { BACKEND_URL, BETTER_VAULT_MODEL } from "@/lib/account/config";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { createElevenLabs } from "@ai-sdk/elevenlabs";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createHuggingFace } from "@ai-sdk/huggingface";
import { createMiniMax } from "@ai-sdk/minimax";
import { createMistral } from "@ai-sdk/mistral";
import { createMoonshotAI } from "@ai-sdk/moonshotai";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createPerplexity } from "@ai-sdk/perplexity";
import { createXai } from "@ai-sdk/xai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import {
  createGateway,
  wrapLanguageModel,
  type ImageModel,
  type LanguageModel,
  type SpeechModel,
  type ToolSet,
} from "ai";
import { chatGPTLanguageModel } from "@/lib/chatgpt/model";
import { providers, type Effort, type ModelRef, type ProviderCredentials } from "./catalog";
import { createOpenCodeModel } from "./opencode";
import { chatGPTAllowed, localProvidersAllowed, parseBaseURL } from "./server-config";

/**
 * Builds the model for one request from the credentials sent with it.
 * Nothing is cached, so a key never outlives the request.
 */
export async function createLanguageModel(
  ref: ModelRef,
  credentials: ProviderCredentials,
  effort: Effort = "provider-default",
): Promise<LanguageModel> {
  const model = await baseLanguageModel(ref, credentials);
  if (effort === "provider-default" || !providers[ref.provider].efforts.includes(effort))
    return model;
  // Every call made with this model (chat, Studio) thinks at the chosen effort.
  return wrapLanguageModel({
    model: model as Parameters<typeof wrapLanguageModel>[0]["model"],
    middleware: { transformParams: async ({ params }) => ({ ...params, reasoning: effort }) },
  });
}

async function baseLanguageModel(
  ref: ModelRef,
  credentials: ProviderCredentials,
): Promise<LanguageModel> {
  const info = providers[ref.provider];
  if (info.kind !== "chat") throw new Error(`${info.name} makes audio only; choose another model.`);
  if (ref.provider === "openai" && credentials.chatgpt) {
    if (!chatGPTAllowed()) throw new Error("Sign in with ChatGPT works in the desktop app only.");
    return chatGPTLanguageModel(ref.modelId);
  }
  if (info.needsKey && !credentials.apiKey)
    throw new Error(`Add an API key for ${info.name} in Settings.`);
  if (info.local && !localProvidersAllowed())
    throw new Error("Local providers are turned off on this server.");

  switch (ref.provider) {
    case "openai":
      return createOpenAI({ apiKey: credentials.apiKey })(ref.modelId);
    case "anthropic":
      return createAnthropic({ apiKey: credentials.apiKey })(ref.modelId);
    case "bettervault":
      // The backend speaks Anthropic's API, meters it and runs only Haiku.
      return createAnthropic({ apiKey: credentials.apiKey, baseURL: `${BACKEND_URL}/v1/ai` })(
        BETTER_VAULT_MODEL,
      );
    case "google":
      return createGoogleGenerativeAI({ apiKey: credentials.apiKey })(ref.modelId);
    case "deepseek":
      return createDeepSeek({ apiKey: credentials.apiKey })(ref.modelId);
    case "openrouter":
      return createOpenRouter({
        apiKey: credentials.apiKey,
        compatibility: "strict",
        // Shown on OpenRouter's app rankings; no user data.
        appName: "better-vault",
        appUrl: "https://better-vault.dev",
      })(ref.modelId);
    case "vercel":
      return createGateway({ apiKey: credentials.apiKey })(ref.modelId);
    case "kimi":
      return createMoonshotAI({ apiKey: credentials.apiKey })(ref.modelId);
    case "mistral":
      return createMistral({ apiKey: credentials.apiKey })(ref.modelId);
    case "xai":
      return createXai({ apiKey: credentials.apiKey })(ref.modelId);
    case "perplexity":
      return createPerplexity({ apiKey: credentials.apiKey })(ref.modelId);
    case "qwen":
      return createAlibaba({ apiKey: credentials.apiKey })(ref.modelId);
    case "minimax":
      return createMiniMax({ apiKey: credentials.apiKey })(ref.modelId);
    case "nvidia":
      return createOpenAICompatible({
        name: ref.provider,
        apiKey: credentials.apiKey,
        baseURL: NVIDIA_URL,
      })(ref.modelId);
    case "huggingface":
      return createHuggingFace({ apiKey: credentials.apiKey })(ref.modelId);
    case "opencode":
      return createOpenCodeModel(ref.modelId, credentials.apiKey ?? "", credentials.baseURL);
    case "ollama":
    case "lmstudio": {
      const base = parseBaseURL(credentials.baseURL, info.defaultBaseURL ?? "");
      return createOpenAICompatible({
        name: ref.provider,
        baseURL: new URL("/v1", base).toString(),
        supportsStructuredOutputs: true,
      })(ref.modelId);
    }
    case "elevenlabs":
      throw new Error(`${info.name} makes audio only.`);
  }
}

/** NVIDIA's API, which speaks OpenAI's. */
export const NVIDIA_URL = "https://integrate.api.nvidia.com/v1";

/** Builds an image model for one request. Only OpenAI and Google draw pictures. */
export function createImageModel(ref: ModelRef, credentials: ProviderCredentials): ImageModel {
  const info = providers[ref.provider];
  if (info.imageModels.length === 0) throw new Error(`${info.name} has no image models.`);
  if (!credentials.apiKey) throw new Error(`Add an API key for ${info.name} in Settings.`);
  switch (ref.provider) {
    case "openai":
      return createOpenAI({ apiKey: credentials.apiKey }).image(ref.modelId);
    case "google":
      return createGoogleGenerativeAI({ apiKey: credentials.apiKey }).image(ref.modelId);
    default:
      throw new Error(`${info.name} has no image models.`);
  }
}

/** Builds a speech model for one request. Only ElevenLabs speaks. */
export function createSpeechModel(ref: ModelRef, credentials: ProviderCredentials): SpeechModel {
  const info = providers[ref.provider];
  if (info.kind !== "audio") throw new Error(`${info.name} does not make speech.`);
  if (!credentials.apiKey) throw new Error(`Add an API key for ${info.name} in Settings.`);
  return createElevenLabs({ apiKey: credentials.apiKey }).speech(ref.modelId);
}

/**
 * The provider's own web search tool, or nothing when it has none.
 * better-vault uses no third-party search service.
 */
export function createWebSearchTools(
  ref: ModelRef,
  credentials: ProviderCredentials,
): ToolSet | undefined {
  switch (ref.provider) {
    case "openai":
      return { web_search: createOpenAI({ apiKey: credentials.apiKey }).tools.webSearch({}) };
    case "anthropic":
    case "bettervault":
      return {
        web_search: createAnthropic({ apiKey: credentials.apiKey }).tools.webSearch_20260318({
          maxUses: 5,
        }),
      };
    case "google":
      return {
        google_search: createGoogleGenerativeAI({ apiKey: credentials.apiKey }).tools.googleSearch(
          {},
        ),
      };
    case "xai":
      return { web_search: createXai({ apiKey: credentials.apiKey }).tools.webSearch({}) };
    default:
      return undefined;
  }
}

/** Perplexity's search is asked for in its request's options rather than as a tool. */
export function webSearchOptions(ref: ModelRef) {
  return ref.provider === "perplexity"
    ? { perplexity: { tools: [{ type: "web_search" }] } }
    : undefined;
}
