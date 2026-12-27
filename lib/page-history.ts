import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { routes } from "@/lib/routes";

/** A page that was open in this tab, at its place in the browser's history. */
export interface VisitedPage {
  path: string;
  title: string;
}

/** The pages seen since the app started, by their place in the browser's history. */
const visited = new Map<number, VisitedPage>();

/** Where this page is in the tab's history. React Router counts it from the first page opened. */
function historyIndex(): number {
  const state: unknown = window.history.state;
  const index = state && typeof state === "object" && "idx" in state ? state.idx : 0;
  return typeof index === "number" ? index : 0;
}

/**
 * How far back the previous page is, and its name if it was seen: the nearest
 * earlier entry that is not this page again (a notebook opened at a source and
 * then at an output is one page). `null` when nothing came before it.
 */
export function previousPage(
  pages: ReadonlyMap<number, VisitedPage>,
  index: number,
  path: string,
): { steps: number; title?: string } | null {
  for (let at = index - 1; at >= 0; at -= 1) {
    const page = pages.get(at);
    if (page?.path !== path) return { steps: at - index, title: page?.title };
  }
  return null;
}

/** Names the browser tab after the page, and remembers the name for the way back to it. */
export function usePageTitle(title: string) {
  const { t } = useTranslation();
  const { pathname, key } = useLocation();
  const appName = t("appName");
  useEffect(() => {
    document.title = title ? `${title} · ${appName}` : appName;
    if (title) visited.set(historyIndex(), { path: pathname, title });
  }, [title, appName, pathname, key]);
}

/** Goes to the page that was open before this one, or to the notebooks when there was none. */
export function useBack() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return {
    /** The previous page and its name; read when the way back is shown. */
    previous: () => previousPage(visited, historyIndex(), pathname),
    back: () => {
      const previous = previousPage(visited, historyIndex(), pathname);
      if (previous) navigate(previous.steps);
      else navigate(routes.home);
    },
  };
}
