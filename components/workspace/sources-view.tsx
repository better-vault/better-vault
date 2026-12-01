import { Add01Icon } from "@hugeicons/core-free-icons";
import { useTranslation } from "react-i18next";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { SourceRow } from "@/components/sources/source-row";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { setAllSourcesSelected, useSources } from "@/lib/db/sources";
import { useWorkspace } from "./workspace-context";

/** The Sources tab: everything in the notebook, and which of it is used. */
export function SourcesView() {
  const { t } = useTranslation("sources");
  const { notebook, setAddSourceOpen, openAddSource, readSource } = useWorkspace();
  const sources = useSources(notebook.id);
  if (!sources) return null;

  const selected = sources.filter((source) => source.selected).length;
  const all = sources.length > 0 && selected === sources.length;

  return (
    <ScrollArea className="h-full">
      <div className="flex min-h-full flex-col gap-4 px-3 pt-4 pb-3">
        <div className="mx-auto flex w-full max-w-2xl items-end justify-between gap-4 px-1 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight">{t("title")}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{t("description")}</p>
          </div>
          <Button shape="pill" className="shrink-0" onClick={() => setAddSourceOpen(true)}>
            <Icon icon={Add01Icon} />
            {t("add")}
          </Button>
        </div>

        {sources.length === 0 ? (
          <NibEmpty
            pose="shelf"
            title={t("empty.title")}
            text={t("empty.body")}
            className="theme-light flex-1 rounded-[1.75rem] bg-pad text-on-pad"
          >
            <Button size="lg" onClick={() => openAddSource("file")}>
              {t("addDialog.choose")}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="dark:bg-card dark:hover:bg-card/80"
              onClick={() => openAddSource("url")}
            >
              {t("empty.pasteLink")}
            </Button>
          </NibEmpty>
        ) : (
          <div className="mx-auto w-full max-w-2xl px-1 pb-7 sm:px-6">
            <label className="mt-6 flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
              <Checkbox
                checked={all}
                indeterminate={selected > 0 && !all}
                onCheckedChange={(checked) => void setAllSourcesSelected(notebook.id, checked)}
              />
              <span className="font-medium">{t("selectAll")}</span>
              <span className="ms-auto text-xs text-muted-foreground">
                {t("selected", { selected, total: sources.length })}
              </span>
            </label>
            <ul className="flex flex-col gap-0.5">
              {sources.map((source) => (
                <li key={source.id}>
                  <SourceRow source={source} onRead={() => readSource(source.id)} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </ScrollArea>
  );
}
