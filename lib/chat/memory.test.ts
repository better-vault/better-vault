import { describe, expect, it } from "vitest";
import {
  createLongMemoryProvider,
  createMemoryProvider,
  defaultMemoryProvider,
  memoryProviderIds,
} from "./memory";

describe("memory providers", () => {
  it("stays off by default", async () => {
    expect(defaultMemoryProvider).toBe("none");
    expect(memoryProviderIds).toContain("longmemory");
    await expect(createMemoryProvider()).resolves.toBeNull();
    await expect(createMemoryProvider({ provider: "none" })).resolves.toBeNull();
  });

  it("ingests and recalls through LongMemory", async () => {
    const memory = createLongMemoryProvider();
    try {
      await memory.ingest({ user_id: "alice", text: "I prefer TypeScript" });
      const result = await memory.recall({ text: "What language?", mode: "strict" });
      expect(result.memories.map((entry) => entry.text).join("\n")).toContain("TypeScript");
      expect(result.context).toContain("TypeScript");
    } finally {
      await memory.close();
    }
  });
});
