import { useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { AddSourceMode } from "@/components/sources/add-source-dialog";
import { stableContext } from "@/lib/context";
import type { Conversation, Notebook, StudioOutput } from "@/lib/db/database";
import type { StudioToolId } from "@/studio/tools";

export type WorkspaceTab = "chat" | "sources" | "studio";

/** A rename or delete asked for on a conversation in History. */
export interface ConversationAction {
  kind: "rename" | "delete";
  conversation: Conversation;
}

/** A rename or delete asked for on a Studio output. */
export interface OutputAction {
  kind: "rename" | "delete";
  output: StudioOutput;
}

interface WorkspaceState {
  notebook: Notebook;
  tab: WorkspaceTab;
  setTab: (tab: WorkspaceTab) => void;
  /** The Studio output shown in the Studio tab. */
  openOutputId: string | null;
  openOutput: (id: string) => void;
  closeOutput: () => void;
  /** The plugin panel shown in the Studio tab, instead of an output. */
  openPanel: { pluginId: string; panelId: string } | null;
  /** Closes the Studio sheet and shows a plugin's panel in the Studio tab. */
  openPluginPanel: (pluginId: string, panelId: string) => void;
  closePluginPanel: () => void;
  studioOpen: boolean;
  setStudioOpen: (open: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  addSourceOpen: boolean;
  addSourceMode: AddSourceMode;
  openAddSource: (mode: AddSourceMode) => void;
  setAddSourceOpen: (open: boolean) => void;
  /** The History sheet: the notebook's chats. */
  historyOpen: boolean;
  setHistoryOpen: (open: boolean) => void;
  conversationAction: ConversationAction | null;
  /** Closes the History sheet and asks to rename or delete a conversation. */
  requestConversationAction: (action: ConversationAction) => void;
  clearConversationAction: () => void;
  /** The Studio tool whose dialog is open. */
  activeTool: StudioToolId | null;
  /** Closes the Studio sheet and opens a tool's dialog. */
  openTool: (id: StudioToolId) => void;
  closeTool: () => void;
  outputAction: OutputAction | null;
  /** Closes the Studio sheet and asks to rename or delete an output. */
  requestOutputAction: (action: OutputAction) => void;
  clearOutputAction: () => void;
  /** The source shown in the reader, and the passage to scroll to. */
  reading: { sourceId: string; passage?: string } | null;
  readSource: (sourceId: string, passage?: string) => void;
  closeReader: () => void;
}

const WorkspaceContext = stableContext<WorkspaceState | null>("workspace", null);

/**
 * The notebook screen's state. Dialogs opened from a sheet live here, outside
 * the sheet, so the sheet can close as its dialog opens.
 */
export function WorkspaceProvider({
  notebook,
  children,
}: {
  notebook: Notebook;
  children: ReactNode;
}) {
  const [tab, setTab] = useState<WorkspaceTab>("chat");
  const [openOutputId, setOpenOutputId] = useState<string | null>(null);
  const [openPanel, setOpenPanel] = useState<WorkspaceState["openPanel"]>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addSourceMode, setAddSourceMode] = useState<AddSourceMode | null>(null);
  const setAddSourceOpen = useCallback(
    (open: boolean) => setAddSourceMode(open ? "file" : null),
    [],
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [conversationAction, setConversationAction] = useState<ConversationAction | null>(null);
  const [activeTool, setActiveTool] = useState<StudioToolId | null>(null);
  const [outputAction, setOutputAction] = useState<OutputAction | null>(null);
  const [reading, setReading] = useState<WorkspaceState["reading"]>(null);

  const value = useMemo<WorkspaceState>(
    () => ({
      notebook,
      tab,
      setTab,
      openOutputId,
      openOutput: (id) => {
        setOpenPanel(null);
        setOpenOutputId(id);
        setStudioOpen(false);
        setTab("studio");
      },
      closeOutput: () => setOpenOutputId(null),
      openPanel,
      openPluginPanel: (pluginId, panelId) => {
        setOpenOutputId(null);
        setOpenPanel({ pluginId, panelId });
        setStudioOpen(false);
        setTab("studio");
      },
      closePluginPanel: () => setOpenPanel(null),
      studioOpen,
      setStudioOpen,
      settingsOpen,
      setSettingsOpen,
      addSourceOpen: addSourceMode !== null,
      addSourceMode: addSourceMode ?? "file",
      openAddSource: setAddSourceMode,
      setAddSourceOpen,
      historyOpen,
      setHistoryOpen,
      conversationAction,
      requestConversationAction: (action) => {
        setHistoryOpen(false);
        setConversationAction(action);
      },
      clearConversationAction: () => setConversationAction(null),
      activeTool,
      openTool: (id) => {
        setStudioOpen(false);
        setActiveTool(id);
      },
      closeTool: () => setActiveTool(null),
      outputAction,
      requestOutputAction: (action) => {
        setStudioOpen(false);
        setOutputAction(action);
      },
      clearOutputAction: () => setOutputAction(null),
      reading,
      readSource: (sourceId, passage) => setReading({ sourceId, passage }),
      closeReader: () => setReading(null),
    }),
    [
      notebook,
      tab,
      openOutputId,
      openPanel,
      studioOpen,
      settingsOpen,
      addSourceMode,
      setAddSourceOpen,
      historyOpen,
      conversationAction,
      activeTool,
      outputAction,
      reading,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceState {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside <WorkspaceProvider>.");
  return context;
}
