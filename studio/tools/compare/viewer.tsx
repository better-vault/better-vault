import { useTranslation } from "react-i18next";
import { Markdown } from "@/components/chat/markdown";
import { Badge } from "@/components/panelui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ToolViewerProps } from "@/studio/shared/form";
import type { CompareData } from "./definition";

const tones = {
  agree: "success",
  differ: "warning",
  conflict: "destructive",
  "only-one": "secondary",
} as const;

export function CompareViewer({ data, onOpenPassage }: ToolViewerProps<CompareData>) {
  const { t } = useTranslation("studio");
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-3xl ring-1 ring-border ring-inset">
      <ScrollArea horizontal className="min-h-0 flex-1">
        <div className="min-w-full">
          {/* The model's words follow their own direction, whatever the interface's. */}
          <div dir="auto" className="max-w-3xl px-5 py-5 text-base leading-7 sm:px-7">
            <Markdown text={data.summary} passages={data.passages} onCite={onOpenPassage} />
          </div>
          <table className="w-full min-w-max border-separate border-spacing-0 text-start">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="w-44 border-y bg-muted px-5 py-3 text-start text-sm font-medium"
                >
                  {t("compare.topic")}
                </th>
                {data.sources.map((source) => (
                  <th
                    key={source.id}
                    scope="col"
                    dir="auto"
                    className="w-60 max-w-72 border-y bg-muted px-5 py-3 text-start text-sm font-medium"
                  >
                    {source.title}
                  </th>
                ))}
                <th
                  scope="col"
                  className="w-28 border-y bg-muted px-5 py-3 text-start text-sm font-medium"
                >
                  {t("compare.verdict")}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row, index) => (
                <tr key={index}>
                  <th
                    scope="row"
                    dir="auto"
                    className="max-w-44 border-b px-5 py-4 text-start align-top font-semibold text-wrap"
                  >
                    {row.topic}
                  </th>
                  {data.sources.map((source) => (
                    <td
                      key={source.id}
                      className="max-w-72 border-b px-5 py-4 align-top text-sm leading-6 text-wrap"
                    >
                      {row.cells[source.id] ? (
                        <div dir="auto">
                          <Markdown
                            text={row.cells[source.id]}
                            passages={data.passages}
                            onCite={onOpenPassage}
                          />
                        </div>
                      ) : (
                        <span className="text-muted-foreground">{t("compare.notAddressed")}</span>
                      )}
                    </td>
                  ))}
                  <td className="border-b px-5 py-4 align-top">
                    <Badge variant={tones[row.verdict]}>
                      {t(`compare.verdicts.${row.verdict}`)}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ScrollArea>
    </div>
  );
}
