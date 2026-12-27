import { updateProvider, updateSettings } from "@/lib/db/settings";
import { providers, type ProviderId } from "./catalog";

/** The provider an API key belongs to, from how it starts. Undefined when it could be any. */
export function providerOfKey(key: string): ProviderId | undefined {
  const value = key.trim();
  if (value.startsWith("sk-ant-")) return "anthropic";
  if (value.startsWith("sk-or-")) return "openrouter";
  if (value.startsWith("vck_")) return "vercel";
  if (value.startsWith("AIza")) return "google";
  if (value.startsWith("sk-proj-") || value.startsWith("sk-svcacct-")) return "openai";
  return undefined;
}

async function fetchModels(
  provider: ProviderId,
  credentials: { apiKey?: string; baseURL?: string },
): Promise<{ models: string[]; contextTokens?: Record<string, number> }> {
  const response = await fetch("/api/models", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ provider, credentials }),
  });
  const body = (await response.json().catch(() => ({}))) as {
    models?: string[];
    contextTokens?: Record<string, number>;
    error?: string;
  };
  if (!response.ok || !body.models) throw new Error(body.error ?? response.statusText);
  return { models: body.models, contextTokens: body.contextTokens };
}

/** Uses a provider's first model in the prompt bar, unless one is chosen already. */
async function chooseModel(provider: ProviderId, models: readonly string[]) {
  const modelId = models[0] ?? providers[provider].suggestedModels[0];
  if (!modelId) return;
  await updateSettings((settings) => {
    settings.model ??= { provider, modelId };
  });
}

/**
 * Saves a provider's key and turns the provider on, once the provider's own
 * model list has accepted the key. Throws the provider's message otherwise.
 */
export async function connectWithKey(provider: ProviderId, key: string): Promise<void> {
  const apiKey = key.trim();
  const list = await fetchModels(provider, { apiKey });
  await updateProvider(provider, {
    enabled: true,
    apiKey,
    models: list.models,
    contextTokens: list.contextTokens ?? {},
  });
  const suggested = providers[provider].suggestedModels.filter((id) => list.models.includes(id));
  await chooseModel(provider, suggested.length > 0 ? suggested : list.models);
}

/** Looks for Ollama and LM Studio on this computer and turns on the ones with a model. */
export async function connectLocal(): Promise<{ name: string; models: number }[]> {
  const found: { name: string; models: number }[] = [];
  for (const provider of ["ollama", "lmstudio"] as const) {
    const baseURL = providers[provider].defaultBaseURL ?? "";
    try {
      const { models, contextTokens } = await fetchModels(provider, { baseURL });
      if (models.length === 0) continue;
      await updateProvider(provider, {
        enabled: true,
        baseURL,
        models,
        contextTokens: contextTokens ?? {},
      });
      await chooseModel(provider, models);
      found.push({ name: providers[provider].name, models: models.length });
    } catch {
      // Not running.
    }
  }
  return found;
}
