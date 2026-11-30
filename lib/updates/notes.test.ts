import { describe, expect, it } from "vitest";
import { highlights, megabytes } from "./notes";

describe("highlights", () => {
  it("reads Markdown lists and keeps the first sentence", () => {
    expect(
      highlights(
        "### Added\n\n- **Bots**: sixteen new accessories.\n- A [gallery](https://x.y). More.",
      ),
    ).toEqual(["Bots", "A gallery"]);
  });
  it("reads the updater's HTML", () => {
    expect(highlights("<ul><li>Notes &amp; <b>graphs</b>. And more</li><li>Two</li></ul>")).toEqual(
      ["Notes & graphs", "Two"],
    );
  });
  it("stops at the count and shortens long lines", () => {
    expect(highlights("- a\n- b\n- c\n- d")).toHaveLength(3);
    expect(highlights(`- ${"word ".repeat(40)}`)[0].length).toBeLessThanOrEqual(90);
  });
  it("has nothing to say about empty notes", () => {
    expect(highlights(null)).toEqual([]);
  });
});

it("writes sizes in megabytes", () => {
  expect(megabytes(92_400_000)).toBe("92 MB");
});
