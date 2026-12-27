import { afterEach, describe, expect, it, vi } from "vitest";
import { providerOfKey } from "./connect";
import { listModels } from "./list-models";

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

afterEach(() => vi.unstubAllGlobals());

describe("Vercel AI Gateway's models", () => {
  it("are its language models, without the batch ones, with their context windows", async () => {
    const fetched = vi.fn(async (url: string) =>
      url.endsWith("/credits")
        ? reply({ balance: "5.00", total_used: "0" })
        : reply({
            data: [
              { id: "anthropic/claude-sonnet-5.6", type: "language", context_window: 1_000_000 },
              { id: "anthropic/claude-sonnet-5.6-batch", type: "language" },
              { id: "openai/gpt-image-2", type: "image" },
            ],
          }),
    );
    vi.stubGlobal("fetch", fetched);
    expect(await listModels("vercel", { apiKey: "test" })).toEqual({
      models: ["anthropic/claude-sonnet-5.6"],
      contextTokens: { "anthropic/claude-sonnet-5.6": 1_000_000 },
    });
  });

  it("are not listed for a key it refuses, though its list is public", async () => {
    vi.stubGlobal("fetch", async (url: string) =>
      url.endsWith("/credits")
        ? reply({ error: { message: "Authentication failed." } }, 401)
        : reply({ data: [] }),
    );
    await expect(listModels("vercel", { apiKey: "test" })).rejects.toThrow("did not accept");
  });
});

describe("a pasted key", () => {
  it("names its provider when its start does", () => {
    expect(providerOfKey(" vck_test ")).toBe("vercel");
    expect(providerOfKey("sk-or-test")).toBe("openrouter");
    expect(providerOfKey("test")).toBeUndefined();
  });
});
