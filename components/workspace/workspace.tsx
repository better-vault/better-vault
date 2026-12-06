import { Link, useSearchParams } from "react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/components/panelui/button";
import { ChatProvider, useChatSession } from "@/components/chat/chat-provider";
import { ConversationActionDialogs } from "@/components/chat/conversation-action-dialogs";
import { PromptBar } from "@/components/chat/prompt-bar";
import { Tabs } from "@/components/panelui/tabs";
import { OutputActionDialogs } from "@/components/studio/output-action-dialogs";
import { StudioRunnerProvider } from "@/components/studio/studio-runner";
import { ToolDialog } from "@/components/studio/tool-dialog";
import { NibEmpty } from "@/components/nib/nib-empty";
import { AddSourceDialog } from "@/components/sources/add-source-dialog";
import { SourceReader } from "@/components/sources/source-reader";
import { useNotebook } from "@/lib/db/notebooks";
import { isStudioToolId } from "@/studio/tools";
import { ChatView } from "./chat-view";
import { SourcesView } from "./sources-view";
import { StudioView } from "./studio-view";
import { TopBar } from "./top-bar";
import { WorkspaceProvider, useWorkspace, type WorkspaceTab } from "./workspace-context";
import { routes } from "@/lib/routes";

/** The notebook screen. */
export function Workspace({ notebookId }: { notebookId: string }) {
  const notebook = useNotebook(notebookId);
  if (notebook === undefined) return <div className="h-full" aria-busy="true" />;
  if (notebook === null) return <NotebookNotFound />;
  return (
    <WorkspaceProvider notebook={notebook}>
      <ChatProvider notebookId={notebook.id}>
        <StudioRunnerProvider notebookId={notebook.id}>
          <WorkspaceLayout />
        </StudioRunnerProvider>
      </ChatProvider>
    </WorkspaceProvider>
  );
}

function WorkspaceLayout() {
  const {
    notebook,
    tab,
    setTab,
    addSourceOpen,
    addSourceMode,
    setAddSourceOpen,
    reading,
    closeReader,
    activeTool,
    closeTool,
    readSource,
    openOutput,
    openTool,
    openAddSource,
  } = useWorkspace();
  const { setMode } = useChatSession();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();

  // Links from the command palette: open a source at a passage, an output, a tab or Add source.
  useEffect(() => {
    if (params.size === 0) return;
    const source = params.get("source");
    const output = params.get("output");
    const view = params.get("tab");
    if (source) {
      setTab("sources");
      readSource(source, params.get("passage") ?? undefined);
    } else if (output) openOutput(output);
    else if (view === "chat" || view === "sources" || view === "studio") setTab(view);
    if (params.get("add") === "source") {
      const how = params.get("how");
      if (how === "url" || how === "file") openAddSource(how);
      else setAddSourceOpen(true);
    }
    // From the command palette: a Studio tool's dialog, or the chat's mode.
    const tool = params.get("tool");
    if (isStudioToolId(tool)) openTool(tool);
    const mode = params.get("mode");
    if (mode === "web" || mode === "sources") setMode(mode);
    setParams({}, { replace: true });
  }, [
    params,
    setParams,
    setTab,
    readSource,
    openOutput,
    setAddSourceOpen,
    openTool,
    setMode,
    openAddSource,
  ]);

  useEffect(() => {
    document.title = `${notebook.title} · ${t("appName")}`;
  }, [notebook.title, t]);

  return (
    <Tabs
      data-bv="notebook"
      value={tab}
      onValueChange={(value) => setTab(value as WorkspaceTab)}
      className="h-full gap-0"
    >
      <TopBar />
      <div className="relative min-h-0 flex-1">
        {/* The prompt belongs to the chat; kept mounted so a draft survives a tab switch. */}
        <Tabs.Content value="chat" keepMounted className="relative h-full">
          <ChatView />
          <PromptBar />
        </Tabs.Content>
        <Tabs.Content value="sources" className="h-full">
          <SourcesView />
        </Tabs.Content>
        <Tabs.Content value="studio" className="h-full">
          <StudioView />
        </Tabs.Content>
      </div>
      <AddSourceDialog
        notebookId={notebook.id}
        open={addSourceOpen}
        initialMode={addSourceMode}
        onOpenChange={setAddSourceOpen}
      />
      <SourceReader reading={reading} onClose={closeReader} />
      <ToolDialog notebookId={notebook.id} toolId={activeTool} onClose={closeTool} />
      <OutputActionDialogs />
      <ConversationActionDialogs />
    </Tabs>
  );
}

function NotebookNotFound() {
  const { t } = useTranslation("workspace");
  return (
    <main className="grid h-full place-items-center p-6">
      <NibEmpty pose="puzzled" heading="h1" title={t("notFound.title")} text={t("notFound.body")}>
        <Link to={routes.home} className={buttonVariants({ size: "lg" })}>
          {t("notFound.action")}
        </Link>
      </NibEmpty>
    </main>
  );
}
