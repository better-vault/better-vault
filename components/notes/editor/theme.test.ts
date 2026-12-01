import { describe, expect, it } from "vitest";

describe("the note editor's theme", () => {
  // CodeMirror throws while it makes the styles when a rule holds a nested one.
  it("can be made", async () => {
    await expect(import("./theme")).resolves.toHaveProperty("notesTheme");
  });
});
