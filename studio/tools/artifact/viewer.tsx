import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SandboxFrame } from "@/components/sandbox-frame";
import type { ToolViewerProps } from "@/studio/shared/form";
import type { ArtifactData } from "./definition";

/** The passages a page cites, in the order of their numbers. */
export function citedPassages(data: ArtifactData) {
  const text = data.html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "");
  const numbers = new Set([...text.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1])));
  return data.passages.filter((passage) => numbers.has(passage.n)).sort((a, b) => a.n - b.n);
}

/**
 * The page the model built, running in a sandbox, and under it the passages
 * it cites: its [n] marks are text inside the frame, so they open from here.
 */
export function ArtifactViewer({ title, data, onOpenPassage }: ToolViewerProps<ArtifactData>) {
  const { t } = useTranslation("studio");
  const cited = useMemo(() => citedPassages(data), [data]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="relative min-h-[28rem] flex-1 overflow-hidden rounded-3xl bg-background ring-1 ring-border">
        <SandboxFrame html={data.html} title={title} className="absolute inset-0" />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        <span>{t("artifact.viewer.sandbox")}</span>
        {cited.length > 0 ? (
          <>
            <span aria-hidden>·</span>
            <span>{t("artifact.viewer.cites")}</span>
            {cited.map((passage) => (
              <button
                key={passage.n}
                type="button"
                onClick={() => onOpenPassage(passage)}
                title={passage.snippet}
                className="max-w-56 cursor-pointer truncate rounded-full bg-muted px-2 py-0.5 text-foreground transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="text-muted-foreground tabular-nums">[{passage.n}]</span>{" "}
                <bdi>{passage.title}</bdi>
              </button>
            ))}
          </>
        ) : null}
      </div>
    </div>
  );
}
