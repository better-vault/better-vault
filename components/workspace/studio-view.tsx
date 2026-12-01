import { Add01Icon } from "@hugeicons/core-free-icons";
import { useTranslation } from "react-i18next";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { OutputList } from "@/components/studio/output-list";
import { OutputViewer } from "@/components/studio/output-viewer";
import { PluginPanelView } from "@/components/plugins/plugin-panel-view";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useOutputs } from "@/lib/db/outputs";
import { useWorkspace } from "./workspace-context";

/** The Studio tab: the open output, or every output when none is open. */
export function StudioView() {
  const { t } = useTranslation("studio");
  const { notebook, openOutput, openOutputId, openPanel, setStudioOpen } = useWorkspace();
  const outputs = useOutputs(notebook.id);

  if (openPanel) return <PluginPanelView {...openPanel} />;
  if (openOutputId) return <OutputViewer id={openOutputId} />;

  if (outputs && outputs.length === 0) {
    return (
      <ScrollArea className="h-full">
        <NibEmpty
          pose="make"
          title={t("view.emptyTitle")}
          text={t("view.emptyBody")}
          className="min-h-full"
        >
          <Button size="lg" onClick={() => setStudioOpen(true)}>
            <Icon icon={Add01Icon} />
            {t("view.openStudio")}
          </Button>
        </NibEmpty>
      </ScrollArea>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="mx-auto max-w-2xl px-4 pt-4 pb-10 sm:px-6">
        <h2 className="mb-3 px-1 text-sm font-medium text-muted-foreground">{t("view.all")}</h2>
        <OutputList notebookId={notebook.id} onOpen={(output) => openOutput(output.id)} />
      </div>
    </ScrollArea>
  );
}
