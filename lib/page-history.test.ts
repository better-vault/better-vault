import { describe, expect, it } from "vitest";
import { previousPage, type VisitedPage } from "./page-history";

const pages = (...list: VisitedPage[]) => new Map(list.map((page, at) => [at, page]));
const home = { path: "/", title: "My vault" };
const cells = { path: "/notebook/cells", title: "Cells" };

describe("the page before this one", () => {
  it("is one step back, with its name", () => {
    expect(previousPage(pages(home, cells), 1, cells.path)).toEqual({
      steps: -1,
      title: "My vault",
    });
  });

  it("skips earlier visits to the same notebook", () => {
    expect(previousPage(pages(home, cells, cells), 2, cells.path)).toEqual({
      steps: -2,
      title: "My vault",
    });
  });

  it("is another notebook when that was open before", () => {
    const war = { path: "/notebook/war", title: "Causes of the war" };
    expect(previousPage(pages(home, war, cells), 2, cells.path)?.title).toBe("Causes of the war");
  });

  it("is known without a name after the page was reloaded", () => {
    expect(previousPage(new Map(), 3, cells.path)).toEqual({ steps: -1, title: undefined });
  });

  it("is nothing when the notebook was the first page opened", () => {
    expect(previousPage(pages(cells), 0, cells.path)).toBeNull();
  });
});
