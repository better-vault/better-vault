import { describe, expect, it } from "vitest";
import { chatProviderIds, providerIds, providers } from "./catalog";
import { providerMarks } from "./provider-icons";
import { createLanguageModel, createWebSearchTools, webSearchOptions } from "./providers";

const cloud = chatProviderIds.filter((id) => providers[id].needsKey && !providers[id].local);

describe("providers", () => {
  it("have a mark and, for chat, a first model", () => {
    for (const id of providerIds) {
      expect(providers[id].id).toBe(id);
      expect(providerMarks[id].paths.length).toBeGreaterThan(0);
    }
    for (const id of cloud) expect(providers[id].suggestedModels.length).toBeGreaterThan(0);
  });

  it("make a model from a key, and say which key is missing", async () => {
    for (const id of cloud) {
      const ref = { provider: id, modelId: providers[id].suggestedModels[0] };
      expect(await createLanguageModel(ref, { apiKey: "test" })).toBeTruthy();
      await expect(createLanguageModel(ref, {})).rejects.toThrow(providers[id].name);
    }
  });

  it("search the web only with the provider's own search", () => {
    for (const id of cloud) {
      const ref = { provider: id, modelId: providers[id].suggestedModels[0] };
      const searches =
        createWebSearchTools(ref, { apiKey: "test" }) !== undefined ||
        webSearchOptions(ref) !== undefined;
      expect(searches).toBe(providers[id].webSearch);
    }
  });
});
