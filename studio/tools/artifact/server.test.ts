import { describe, expect, it } from "vitest";
import { extractHtml, pageProblem, pageTitle } from "./server";

const page = `<!doctype html><html><head><title>Supply &amp; demand</title></head><body><p>Hi [1]</p><script>let a = 1;</script></body></html>`;

describe("extractHtml", () => {
  it("unwraps a fenced reply", () => {
    expect(extractHtml("Here it is:\n```html\n" + page + "\n```\nEnjoy")).toBe(page);
  });

  it("drops words before the document", () => {
    expect(extractHtml("Sure! " + page)).toBe(page);
  });
});

describe("pageProblem", () => {
  it("accepts a self-contained page", () => {
    expect(pageProblem(page)).toBeNull();
  });

  it("rejects a page that is not whole", () => {
    expect(pageProblem("<div>Hi</div>")).toMatch(/complete HTML/);
  });

  it("rejects scripts, styles and pictures from the network", () => {
    const withScript = page.replace(
      "<script>",
      '<script src="https://cdn.example.com/x.js"></script><script>',
    );
    expect(pageProblem(withScript)).toMatch(/network/);
    expect(
      pageProblem(
        page.replace("</head>", '<link rel="stylesheet" href="//fonts.example.com/a.css"></head>'),
      ),
    ).toMatch(/network/);
    expect(
      pageProblem(
        page.replace(
          "</head>",
          "<style>body{background:url(https://x.example/a.png)}</style></head>",
        ),
      ),
    ).toMatch(/network/);
  });

  it("allows inline data and in-page links", () => {
    expect(
      pageProblem(
        page.replace("<p>", '<img src="data:image/png;base64,AA"><a href="#top">Top</a><p>'),
      ),
    ).toBeNull();
  });
});

describe("pageTitle", () => {
  it("reads the title", () => {
    expect(pageTitle(page, "Artifact")).toBe("Supply & demand");
  });

  it("falls back without one", () => {
    expect(pageTitle("<html></html>", "Artifact")).toBe("Artifact");
  });
});
