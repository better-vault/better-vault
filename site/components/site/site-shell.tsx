"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";

/**
 * The page and its navigation. On the landing page the navigation lies over
 * the hero. The route says so, not the content: Next keeps the last pages in
 * the document, hidden, so their content can't tell which one is shown.
 */
export function SiteShell({ children }: { children: ReactNode }) {
  const home = useSelectedLayoutSegment() === null;
  return (
    <div className="site-page" data-home={home || undefined}>
      {children}
    </div>
  );
}
