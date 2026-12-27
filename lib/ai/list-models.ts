import { listChatGPTModels } from "@/lib/chatgpt/model";
import { providers, type ProviderCredentials, type ProviderId } from "./catalog";
import { listOpenCodeModels } from "./opencode";
import { NVIDIA_URL } from "./providers";
import { chatGPTAllowed, localProvidersAllowed, parseBaseURL } from "./server-config";

const TIMEOUT = 10_000;
const VERCEL_GATEWAY_URL = "https://ai-gateway.vercel.sh/v1";

async function getJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(TIMEOUT),
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") throw error;
    throw new Error(`Could not reach ${new URL(url).origin}. Is the server running?`);
  }
  if (!response.ok) {
    let reason = response.statusText;
    try {
      const body = (await response.json()) as { error?: { message?: string } | string };
      reason = typeof body.error === "string" ? body.error : (body.error?.message ?? reason);
    } catch {
      // Not JSON; the status text will do.
    }
    throw new Error(`${response.status} ${reason}`.trim());
  }
  return (await response.json()) as T;
}

// Models that do not chat (audio, images, embeddings, …).
const NOT_CHAT =
  /(audio|realtime|transcribe|tts|image|embed|moderation|whisper|dall-e|computer-use|robotics|native-audio|live|veo|imagen|aqa)/i;

const byNewest = (a: string, b: string) => b.localeCompare(a, "en", { numeric: true });

export interface ModelList {
  models: string[];
  /** Each model's context window in tokens, where the provider says. */
  contextTokens: Record<string, number>;
}

/** Lists the chat models a provider offers to these credentials, with their context windows. */
export async function listModels(
  provider: ProviderId,
  credentials: ProviderCredentials,
): Promise<ModelList> {
  const contextTokens: Record<string, number> = {};
  const models = await listModelIds(provider, credentials, contextTokens);
  return { models, contextTokens };
}

async function listModelIds(
  provider: ProviderId,
  credentials: ProviderCredentials,
  contextTokens: Record<string, number>,
): Promise<string[]> {
  const info = providers[provider];
  if (provider === "openai" && credentials.chatgpt) {
    if (!chatGPTAllowed()) throw new Error("Sign in with ChatGPT works in the desktop app only.");
    return listChatGPTModels();
  }
  if (info.needsKey && !credentials.apiKey) throw new Error("An API key is needed.");
  if (info.local && !localProvidersAllowed())
    throw new Error("Local providers are turned off on this server.");

  switch (provider) {
    case "openai": {
      const body = await getJson<{ data: { id: string }[] }>("https://api.openai.com/v1/models", {
        authorization: `Bearer ${credentials.apiKey}`,
      });
      return body.data
        .map((model) => model.id)
        .filter(
          (id) =>
            /^(gpt-|o\d|chatgpt-)/.test(id) && !NOT_CHAT.test(id) && !/search|instruct/.test(id),
        )
        .sort(byNewest);
    }
    case "anthropic": {
      const body = await getJson<{ data: { id: string; max_input_tokens?: number }[] }>(
        "https://api.anthropic.com/v1/models?limit=100",
        {
          "x-api-key": credentials.apiKey ?? "",
          "anthropic-version": "2023-06-01",
        },
      );
      for (const model of body.data)
        if (model.max_input_tokens) contextTokens[model.id] = model.max_input_tokens;
      return body.data.map((model) => model.id);
    }
    case "google": {
      const body = await getJson<{
        models?: {
          name: string;
          supportedGenerationMethods?: string[];
          inputTokenLimit?: number;
        }[];
      }>("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000", {
        "x-goog-api-key": credentials.apiKey ?? "",
      });
      for (const model of body.models ?? [])
        if (model.inputTokenLimit)
          contextTokens[model.name.replace(/^models\//, "")] = model.inputTokenLimit;
      return (body.models ?? [])
        .filter((model) => model.supportedGenerationMethods?.includes("generateContent"))
        .map((model) => model.name.replace(/^models\//, ""))
        .filter((id) => id.startsWith("gemini") && !NOT_CHAT.test(id))
        .sort(byNewest);
    }
    case "deepseek": {
      const body = await getJson<{ data: { id: string }[] }>("https://api.deepseek.com/models", {
        authorization: `Bearer ${credentials.apiKey}`,
      });
      return body.data.map((model) => model.id).sort(byNewest);
    }
    case "openrouter": {
      // The key's own list: only models it may use, with their context windows.
      const body = await getJson<{
        data: {
          id: string;
          context_length?: number;
          architecture?: { output_modalities?: string[] };
        }[];
      }>("https://openrouter.ai/api/v1/models/user", {
        authorization: `Bearer ${credentials.apiKey}`,
      });
      const chat = body.data.filter(
        (model) =>
          !model.id.endsWith(":batch") &&
          (model.architecture?.output_modalities ?? ["text"]).includes("text") &&
          !NOT_CHAT.test(model.id),
      );
      for (const model of chat)
        if (model.context_length) contextTokens[model.id] = model.context_length;
      return chat.map((model) => model.id);
    }
    case "vercel": {
      // The model list is public, so the key is checked by asking for its credits.
      await getJson(`${VERCEL_GATEWAY_URL}/credits`, {
        authorization: `Bearer ${credentials.apiKey}`,
      }).catch((error: unknown) => {
        if (error instanceof Error && error.message.startsWith("401"))
          throw new Error("401 Vercel AI Gateway did not accept this key.");
        throw error;
      });
      const body = await getJson<{
        data: { id: string; type?: string; context_window?: number }[];
      }>(`${VERCEL_GATEWAY_URL}/models`);
      const chat = body.data.filter(
        (model) => model.type === "language" && !model.id.endsWith("-batch"),
      );
      for (const model of chat)
        if (model.context_window) contextTokens[model.id] = model.context_window;
      return chat.map((model) => model.id);
    }
    case "kimi": {
      const body = await getJson<{ data: { id: string; context_length?: number }[] }>(
        "https://api.moonshot.ai/v1/models",
        { authorization: `Bearer ${credentials.apiKey}` },
      );
      for (const model of body.data)
        if (model.context_length) contextTokens[model.id] = model.context_length;
      return body.data
        .map((model) => model.id)
        .filter((id) => !NOT_CHAT.test(id))
        .sort(byNewest);
    }
    case "mistral": {
      const body = await getJson<{
        data: {
          id: string;
          max_context_length?: number;
          capabilities?: { completion_chat?: boolean };
        }[];
      }>("https://api.mistral.ai/v1/models", { authorization: `Bearer ${credentials.apiKey}` });
      const chat = body.data.filter(
        (model) => model.capabilities?.completion_chat !== false && !NOT_CHAT.test(model.id),
      );
      for (const model of chat)
        if (model.max_context_length) contextTokens[model.id] = model.max_context_length;
      return [...new Set(chat.map((model) => model.id))].sort(byNewest);
    }
    case "xai":
    case "qwen":
    case "minimax":
    case "nvidia": {
      const url = {
        xai: "https://api.x.ai/v1/models",
        qwen: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/models",
        minimax: "https://api.minimax.io/v1/models",
        nvidia: `${NVIDIA_URL}/models`,
      }[provider];
      const body = await getJson<{ data: { id: string }[] }>(url, {
        authorization: `Bearer ${credentials.apiKey}`,
      });
      return body.data
        .map((model) => model.id)
        .filter((id) => !NOT_CHAT.test(id) && !/embed|safety|guard|retriever|topic/i.test(id))
        .sort(byNewest);
    }
    case "huggingface": {
      const body = await getJson<{
        data: {
          id: string;
          architecture?: { output_modalities?: string[] };
          providers?: { context_length?: number }[];
        }[];
      }>("https://router.huggingface.co/v1/models", {
        authorization: `Bearer ${credentials.apiKey}`,
      });
      const chat = body.data.filter((model) =>
        (model.architecture?.output_modalities ?? ["text"]).includes("text"),
      );
      for (const model of chat) {
        const longest = Math.max(0, ...(model.providers ?? []).map((at) => at.context_length ?? 0));
        if (longest) contextTokens[model.id] = longest;
      }
      return chat.map((model) => model.id);
    }
    case "perplexity":
      // Its other models always search; see the catalog.
      return [...info.suggestedModels];
    case "opencode":
      return listOpenCodeModels(credentials.baseURL);
    case "bettervault":
      return [...info.suggestedModels];
    case "elevenlabs": {
      // Its speech models; the voices are listed by /api/voices.
      return [...info.suggestedModels];
    }
    case "ollama": {
      const base = parseBaseURL(credentials.baseURL, info.defaultBaseURL ?? "");
      const body = await getJson<{ models: { name: string }[] }>(
        new URL("/api/tags", base).toString(),
      );
      return body.models.map((model) => model.name).filter((id) => !NOT_CHAT.test(id));
    }
    case "lmstudio": {
      const base = parseBaseURL(credentials.baseURL, info.defaultBaseURL ?? "");
      const body = await getJson<{ data: { id: string }[] }>(
        new URL("/v1/models", base).toString(),
      );
      return body.data.map((model) => model.id).filter((id) => !NOT_CHAT.test(id));
    }
  }
}
