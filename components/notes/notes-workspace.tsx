import {
  Add01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  BookOpen01Icon,
  Cancel01Icon,
  Edit02Icon,
  FileImportIcon,
  HierarchyCircle01Icon,
  KeyboardIcon,
  MoreHorizontalIcon,
  Note01Icon,
  SidebarRightIcon,
} from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { MenuActions, type MenuAction } from "@/components/common/action-menu";
import { Segmented } from "@/components/common/segmented";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Button, buttonVariants } from "@/components/panelui/button";
import { Menu } from "@/components/panelui/menu";
import { Sheet } from "@/components/panelui/sheet";
import { Icon } from "@/components/icon";
import { ScrollArea } from "@/components/ui/scroll-area";
import { openCommandPalette } from "@/lib/command";
import { useBots } from "@/lib/db/bots";
import { createNote, renameNote, saveNoteBody } from "@/lib/db/notes";
import type { Note, NoteLink, Vault } from "@/lib/db/types";
import { useCurrentVault } from "@/lib/db/vaults";
import type { GraphNode } from "@/lib/notes/graph";
import { backlinksOf, resolveLink } from "@/lib/notes/resolve";
import { extractHeadings, sameName } from "@/lib/notes/syntax";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { CompletionWorld } from "./editor/completion";
import { NoteEditor, type NoteEditorHandle } from "./editor/note-editor";
import { GraphView } from "./graph-view";
import { AuthorChip, NoteEdited } from "./note-author";
import { useNoteActions } from "./note-actions";
import { NoteTabs } from "./note-tabs";
import { NoteDetails } from "./note-details";
import { NoteList } from "./note-list";
import { NoteReader } from "./note-reader";
import { NoteSwitcher } from "./note-switcher";
import { ShortcutsDialog, keyLabel } from "./shortcuts-dialog";
import { useNotesWorld } from "./use-notes-world";

const GRAPH_TAB = "graph";
const TABS_KEY = "better-vault:notes-tabs";
const MODE_KEY = "better-vault:notes-mode";
const DETAILS_KEY = "better-vault:notes-details";

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private windows may refuse storage; the page works without it.
  }
};

/**
 * The notes page, in the spirit of Obsidian: a list of the vault's notes,
 * tabs of open notes with a Live Preview editor (or the reading view), the
 * note's backlinks and outline, and the graph of how everything links,
 * across vaults. Obsidian's keys work throughout.
 */
export default function NotesWorkspace() {
  const { t } = useTranslation("notes");
  const { t: common } = useTranslation();
  const navigate = useNavigate();
  const world = useNotesWorld();
  const vaultId = useCurrentVault(world?.vaults);
  const [params, setParams] = useSearchParams();
  const activeId = params.get("note");
  const graphOpen = params.get("graph") === "1";
  const notebookFilter = params.get("notebook");

  const [tabs, setTabs] = useState<string[]>(() => read<string[]>(TABS_KEY, []));
  const [mode, setMode] = useState<"edit" | "read">(() => read(MODE_KEY, "edit"));
  const [details, setDetails] = useState<boolean>(() => read(DETAILS_KEY, true));
  const [query, setQuery] = useState("");
  const [phoneList, setPhoneList] = useState(false);
  const [phoneDetails, setPhoneDetails] = useState(false);
  const [switcher, setSwitcher] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  // A note just made gets its title selected, ready to type over.
  const [freshNote, setFreshNote] = useState<string | null>(null);
  const history = useRef<{ back: string[]; forward: string[] }>({ back: [], forward: [] });
  const editor = useRef<NoteEditorHandle>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const pendingReveal = useRef<string | null>(null);

  const bots = useBots();
  const authors = useMemo(() => new Map(bots?.map((bot) => [bot.id, bot])), [bots]);
  const notes = world?.notes;
  const byId = useMemo(() => new Map((notes ?? []).map((note) => [note.id, note])), [notes]);
  const note = activeId ? (byId.get(activeId) ?? null) : null;
  const listNotes = useMemo(
    () =>
      (notes ?? []).filter((each) =>
        notebookFilter ? each.notebookId === notebookFilter : each.vaultId === vaultId,
      ),
    [notes, vaultId, notebookFilter],
  );
  const filterNotebook = notebookFilter
    ? world?.notebooks.find((each) => each.id === notebookFilter)
    : undefined;

  useEffect(() => write(TABS_KEY, tabs), [tabs]);
  useEffect(() => write(MODE_KEY, mode), [mode]);
  useEffect(() => write(DETAILS_KEY, details), [details]);

  const show = useCallback(
    (next: { note?: string | null; graph?: boolean }, record = true) => {
      setPhoneList(false);
      setPhoneDetails(false);
      const current = params.get("graph") === "1" ? GRAPH_TAB : params.get("note");
      const target = next.graph ? GRAPH_TAB : (next.note ?? null);
      if (record && current && current !== target) {
        history.current.back.push(current);
        history.current.forward = [];
      }
      const out: Record<string, string> = { view: "notes" };
      if (notebookFilter) out.notebook = notebookFilter;
      if (next.graph) out.graph = "1";
      const keep = next.graph ? (params.get("note") ?? undefined) : (next.note ?? undefined);
      if (keep) out.note = keep;
      setParams(out);
    },
    [params, setParams, notebookFilter],
  );

  /** Opens a note in the current tab, or a new one (⌘-click). */
  const open = useCallback(
    (id: string, newTab = false) => {
      setTabs((current) => {
        if (current.includes(id)) return current;
        const at = current.indexOf(graphOpen ? GRAPH_TAB : (activeId ?? ""));
        if (newTab || at < 0) return [...current, id];
        const next = [...current];
        next[at] = id;
        return next;
      });
      show({ note: id });
    },
    [activeId, graphOpen, show],
  );

  const openGraph = useCallback(() => {
    setTabs((current) => (current.includes(GRAPH_TAB) ? current : [...current, GRAPH_TAB]));
    show({ graph: true });
  }, [show]);

  const closeTab = useCallback(
    (id: string) => {
      setTabs((current) => {
        const at = current.indexOf(id);
        const next = current.filter((each) => each !== id);
        const isActive = id === (graphOpen ? GRAPH_TAB : activeId);
        if (isActive) {
          const neighbour = next[Math.min(at, next.length - 1)];
          if (neighbour === GRAPH_TAB) show({ graph: true }, false);
          else show({ note: neighbour ?? null }, false);
        }
        return next;
      });
    },
    [activeId, graphOpen, show],
  );

  const newNote = useCallback(
    async (title = "") => {
      const created = await createNote({
        vaultId: filterNotebook?.vaultId ?? vaultId,
        title: title || t("untitled"),
        notebookId: notebookFilter,
      });
      setFreshNote(created.id);
      open(created.id);
      setMode("edit");
    },
    [vaultId, notebookFilter, filterNotebook, open, t],
  );

  const revealHeading = useCallback(
    (heading: string) => {
      if (!note) return;
      const found = extractHeadings(note.body).find((each) => sameName(each.text, heading));
      if (!found) return;
      setMode("edit");
      requestAnimationFrame(() => editor.current?.reveal(found.from));
    },
    [note],
  );

  const openLink = useCallback(
    async (link: NoteLink) => {
      if (!world) return;
      if (!link.target && link.heading) return revealHeading(link.heading);
      const fromVault = note?.vaultId ?? vaultId;
      const target = resolveLink(link, world, fromVault);
      if (target?.kind === "note") {
        pendingReveal.current = link.heading ?? null;
        open(target.note.id);
      } else if (target?.kind === "notebook") {
        navigate(routes.notebook(target.notebook.id));
      } else if (target?.kind === "source") {
        navigate(
          `${routes.notebook(target.source.notebookId)}?source=${encodeURIComponent(target.source.id)}`,
        );
      } else if (link.kind === "note" && link.target) {
        // A link to nothing yet creates the note, in the vault it names.
        const slash = link.target.indexOf("/");
        const named =
          slash > 0
            ? world.vaults.find((v) => sameName(world.vaultName(v), link.target.slice(0, slash)))
            : undefined;
        const created = await createNote({
          vaultId: named?.id ?? fromVault,
          title: named ? link.target.slice(slash + 1) : link.target,
          notebookId: notebookFilter,
        });
        open(created.id);
      } else {
        toast.error(t("missing"));
      }
    },
    [world, note, vaultId, open, navigate, revealHeading, notebookFilter, t],
  );

  // After following a `[[Note#Heading]]` link, scroll to the heading once the note is open.
  useEffect(() => {
    const heading = pendingReveal.current;
    if (!heading || !note) return;
    pendingReveal.current = null;
    revealHeading(heading);
  }, [note, revealHeading]);

  const go = useCallback(
    (direction: "back" | "forward") => {
      const stacks = history.current;
      const from = direction === "back" ? stacks.back : stacks.forward;
      const to = direction === "back" ? stacks.forward : stacks.back;
      const target = from.pop();
      if (!target) return;
      const current = graphOpen ? GRAPH_TAB : activeId;
      if (current) to.push(current);
      if (target === GRAPH_TAB) show({ graph: true }, false);
      else {
        setTabs((list) => (list.includes(target) ? list : [...list, target]));
        show({ note: target }, false);
      }
    },
    [activeId, graphOpen, show],
  );

  // Obsidian's workspace keys. Editing keys live in the editor itself.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      const typing =
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable || ["INPUT", "TEXTAREA"].includes(event.target.tagName));
      if (mod && !event.shiftKey && !event.altKey && key === "n") {
        event.preventDefault();
        void newNote();
      } else if (mod && !event.shiftKey && key === "o") {
        event.preventDefault();
        setSwitcher(true);
      } else if (mod && !event.shiftKey && key === "p") {
        event.preventDefault();
        openCommandPalette();
      } else if (mod && event.shiftKey && key === "f") {
        event.preventDefault();
        setPhoneList(true);
        requestAnimationFrame(() => searchRef.current?.focus());
      } else if (mod && !event.shiftKey && key === "e") {
        event.preventDefault();
        setMode((current) => (current === "edit" ? "read" : "edit"));
      } else if (mod && !event.shiftKey && key === "g") {
        event.preventDefault();
        if (graphOpen) show({ note: activeId });
        else openGraph();
      } else if (mod && event.altKey && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        go(event.key === "ArrowLeft" ? "back" : "forward");
      } else if (mod && !event.shiftKey && key === "w") {
        const current = graphOpen ? GRAPH_TAB : activeId;
        if (current) {
          event.preventDefault();
          closeTab(current);
        }
      } else if (!mod && event.key === "?" && !typing) {
        event.preventDefault();
        setShortcuts(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newNote, openGraph, show, go, closeTab, graphOpen, activeId]);

  const completion = useCallback((): CompletionWorld => {
    if (!world) return { notes: [], notebooks: [], sources: [], tags: [] };
    const here = note?.vaultId ?? vaultId;
    const vaultLabel = new Map(world.vaults.map((vault) => [vault.id, world.vaultName(vault)]));
    return {
      notes: world.notes
        .filter((each) => each.id !== note?.id)
        .map((each) => ({
          title: each.title,
          vault: vaultLabel.get(each.vaultId) ?? "",
          aliases: each.aliases,
          here: each.vaultId === here,
        })),
      notebooks: world.notebooks.map((each) => each.title),
      sources: world.sources.map((each) => each.title),
      tags: [...new Set(world.notes.flatMap((each) => each.tags))].sort(),
    };
  }, [world, note, vaultId]);

  const resolves = useCallback(
    (link: NoteLink) =>
      (!link.target && !!link.heading) ||
      (world ? resolveLink(link, world, note?.vaultId ?? vaultId) !== null : false),
    [world, note, vaultId],
  );

  if (!world) return null;

  const vaultLabel = (each: Note) => {
    if (each.vaultId === vaultId) return null;
    const vault = world.vaults.find((v) => v.id === each.vaultId);
    return vault ? world.vaultName(vault) : null;
  };
  const activeTab = graphOpen ? GRAPH_TAB : activeId;
  // Tabs of deleted notes are left out.
  const visibleTabs = tabs.filter((id) => id === GRAPH_TAB || byId.has(id));
  if (activeTab && !visibleTabs.includes(activeTab) && (note || graphOpen))
    visibleTabs.push(activeTab);

  const onGraphNode = (node: GraphNode) => {
    const colon = node.id.indexOf(":");
    const kind = node.id.slice(0, colon);
    const id = node.id.slice(colon + 1);
    if (kind === "note") open(id);
    else if (kind === "missing") void openLink({ kind: "note", target: node.label, embed: false });
    else if (kind === "notebook") navigate(routes.notebook(id));
    else if (kind === "source") {
      const source = world.sources.find((each) => each.id === id);
      if (source)
        navigate(`${routes.notebook(source.notebookId)}?source=${encodeURIComponent(id)}`);
    } else if (kind === "tag") {
      setQuery(node.label);
      setPhoneList(true);
    }
  };

  const hasOpen = graphOpen || !!note;
  const showList = phoneList || (!hasOpen && listNotes.length > 0);
  const canShowList = hasOpen || listNotes.length > 0;
  const showMode = (next: "edit" | "read" | "graph") => {
    if (next === "graph") openGraph();
    else {
      if (graphOpen) show({ note: activeId });
      setMode(next);
    }
  };
  const detailPanel = note && (
    <NoteDetails
      note={note}
      world={world}
      authors={authors}
      vaultColors={world.vaultColors}
      onGraphNode={onGraphNode}
      onOpen={open}
      onLinkMention={(other) => {
        const pattern = new RegExp(
          `(^|[^\\p{L}\\p{N}\\[])(${note.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?![\\p{L}\\p{N}\\]])`,
          "iu",
        );
        void saveNoteBody(
          other.id,
          other.body.replace(
            pattern,
            (_, lead: string, name: string) =>
              `${lead}[[${note.title}${name === note.title ? "" : `|${name}`}]]`,
          ),
        );
      }}
      onHeading={(offset) => {
        setPhoneDetails(false);
        setMode("edit");
        requestAnimationFrame(() => editor.current?.reveal(offset));
      }}
    />
  );
  const heading = note && (
    <div className="mx-auto flex w-full max-w-[46rem] flex-col gap-2 px-5 pt-3 sm:px-8 xl:px-12">
      {note.createdBy ? (
        <AuthorChip note={note} createdBy={note.createdBy} authors={authors} />
      ) : null}
      <NoteTitle key={`${note.id}:${note.title}`} note={note} autoFocus={freshNote === note.id} />
    </div>
  );
  const metadata = note && (
    <p className="text-xs text-muted-foreground sm:ms-auto">
      <NoteEdited time={note.updatedAt} author={note.updatedBy} authors={authors} /> ·{" "}
      {t("words", { count: note.body.trim() ? note.body.trim().split(/\s+/).length : 0 })}
    </p>
  );

  return (
    <div className="flex h-full min-h-0 bg-card">
      <div
        className={cn(
          "hidden min-w-0 flex-1 flex-col overflow-hidden md:w-56 md:flex-none md:border-e xl:w-[17rem]",
          canShowList && "md:flex",
          showList && "flex",
        )}
      >
        <NoteList
          title={t("title")}
          authors={authors}
          importRef={importRef}
          banner={
            filterNotebook ? (
              <div className="flex items-center gap-2 rounded-xl bg-muted px-2.5 py-1 text-xs">
                <span className="min-w-0 flex-1 truncate">
                  {t("fromNotebook", { title: filterNotebook.title })}
                </span>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={t("thisVault")}
                  onClick={() =>
                    setParams({ view: "notes", ...(activeId ? { note: activeId } : {}) })
                  }
                >
                  <Icon icon={Cancel01Icon} />
                </Button>
              </div>
            ) : null
          }
          notes={listNotes}
          vaults={world.vaults}
          activeId={graphOpen ? null : activeId}
          query={query}
          onQuery={setQuery}
          onOpen={open}
          onCreate={() => void newNote()}
          onImport={async (files) => {
            let opened: string | null = null;
            for (const file of files) {
              const created = await createNote({
                vaultId: filterNotebook?.vaultId ?? vaultId,
                title: file.name.replace(/\.(md|markdown|txt)$/i, ""),
                body: await file.text(),
                notebookId: notebookFilter,
              });
              opened ??= created.id;
            }
            toast.success(t("actions.imported", { count: files.length }));
            if (opened) open(opened);
          }}
          onDeleted={closeTab}
          searchRef={searchRef}
        />
        <div className="flex flex-wrap gap-1.5 border-t p-3 md:hidden">
          <Button size="sm" variant="ghost" onClick={() => setSwitcher(true)}>
            {t("actions.quickSwitcher")}
          </Button>
          <Button size="sm" variant="ghost" onClick={openGraph}>
            {t("tabs.graph")}
          </Button>
          {hasOpen ? (
            <Button size="sm" variant="ghost" onClick={() => setPhoneList(false)}>
              {t("actions.resume")}
            </Button>
          ) : null}
        </div>
      </div>

      <div
        className={cn("flex min-w-0 flex-1 flex-col overflow-hidden", showList && "hidden md:flex")}
      >
        <div
          data-bv="note-tabs"
          className="flex h-12 shrink-0 items-center gap-1 px-3 md:h-[3.75rem] md:px-4"
        >
          {hasOpen ? (
            <Button
              size="icon-sm"
              variant="ghost"
              className="md:hidden"
              aria-label={t("actions.showList")}
              onClick={() => setPhoneList(true)}
            >
              <Icon icon={ArrowLeft01Icon} className="rtl:rotate-180" />
            </Button>
          ) : null}
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => go("back")}
            aria-label={t("actions.back")}
            title={`${t("actions.back")} (${keyLabel("Mod+Alt+←")})`}
            className="hidden text-muted-foreground md:inline-flex"
          >
            <Icon icon={ArrowLeft01Icon} className="rtl:rotate-180" />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => go("forward")}
            aria-label={t("actions.forward")}
            title={`${t("actions.forward")} (${keyLabel("Mod+Alt+→")})`}
            className="hidden text-muted-foreground md:inline-flex"
          >
            <Icon icon={ArrowRight01Icon} className="rtl:rotate-180" />
          </Button>
          <NoteTabs
            tabs={visibleTabs}
            active={activeTab}
            graphTab={GRAPH_TAB}
            labelOf={(id) => (id === GRAPH_TAB ? t("tabs.graph") : (byId.get(id)?.title ?? ""))}
            onShow={(id) => (id === GRAPH_TAB ? show({ graph: true }) : show({ note: id }))}
            onClose={closeTab}
          />
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => setSwitcher(true)}
            aria-label={t("actions.quickSwitcher")}
            title={t("actions.quickSwitcher")}
            className="hidden md:inline-flex"
          >
            <Icon icon={Add01Icon} />
          </Button>
          <div className="hidden shrink-0 md:block">
            <Segmented
              size="sm"
              aria-label={t("modes.toggle")}
              value={graphOpen ? "graph" : mode}
              onValueChange={showMode}
              options={[
                { value: "read", label: t("modes.readButton"), disabled: !note },
                { value: "edit", label: t("modes.editButton"), disabled: !note },
                { value: "graph", label: t("tabs.graph") },
              ]}
            />
          </div>
          {note && !graphOpen ? (
            <>
              <Button
                size="icon-sm"
                variant="ghost"
                className="md:hidden"
                aria-label={t("modes.toggle")}
                onClick={() => showMode(mode === "edit" ? "read" : "edit")}
              >
                <Icon icon={mode === "edit" ? BookOpen01Icon : Edit02Icon} />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                onClick={() => setDetails((current) => !current)}
                aria-label={details ? t("panes.hide") : t("panes.show")}
                aria-pressed={details}
                title={details ? t("panes.hide") : t("panes.show")}
                className={cn("hidden lg:inline-flex", details && "bg-muted")}
              >
                <Icon icon={SidebarRightIcon} className="rtl:-scale-x-100" />
              </Button>
            </>
          ) : null}
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => setShortcuts(true)}
            aria-label={t("actions.shortcuts")}
            title={`${t("actions.shortcuts")} (?)`}
            className="hidden text-muted-foreground md:inline-flex"
          >
            <Icon icon={KeyboardIcon} />
          </Button>
          <WorkspaceMenu
            key={note?.id ?? ""}
            note={graphOpen ? null : note}
            vaults={world.vaults}
            onOpenTab={() => note && open(note.id, true)}
            onDeleted={() => note && closeTab(note.id)}
            onDetails={note && !graphOpen ? () => setPhoneDetails(true) : undefined}
            onSwitcher={() => setSwitcher(true)}
            onBack={() => go("back")}
            onForward={() => go("forward")}
            onGraph={() => (graphOpen ? show({ note: activeId }) : openGraph())}
            onShortcuts={() => setShortcuts(true)}
          />
        </div>

        {graphOpen ? (
          <GraphView
            world={world}
            authors={authors}
            vaultColors={world.vaultColors}
            focusId={note?.id ?? null}
            onOpen={onGraphNode}
          />
        ) : note ? (
          <>
            <div className="flex min-h-0 flex-1">
              <div className="flex min-w-0 flex-1 flex-col">
                {mode === "edit" ? (
                  <>
                    {heading}
                    <div className="mx-auto flex w-full max-w-[46rem] px-5 pt-1 sm:px-8 xl:px-12">
                      {metadata}
                    </div>
                    <div className="min-h-0 flex-1">
                      <EditorPane
                        note={note}
                        editorRef={editor}
                        world={completion}
                        resolves={resolves}
                        onOpenLink={openLink}
                      />
                    </div>
                  </>
                ) : (
                  <ScrollArea className="min-h-0 flex-1">
                    {heading}
                    <div className="mx-auto max-w-[46rem] px-5 pt-3 pb-12 sm:px-8 xl:px-12">
                      <NoteReader
                        className="note-reading"
                        metadata={metadata}
                        body={note.body}
                        world={world}
                        vaultId={note.vaultId}
                        onOpenLink={openLink}
                        onTag={(tag) => {
                          setQuery(`#${tag}`);
                          setPhoneList(true);
                        }}
                      />
                    </div>
                  </ScrollArea>
                )}
              </div>
              {details ? (
                <div className="hidden w-[17rem] shrink-0 flex-col pe-2 lg:flex xl:w-[20rem]">
                  {detailPanel}
                </div>
              ) : null}
            </div>
            <div className="mx-3 mb-3 flex shrink-0 flex-wrap items-center justify-between gap-1 rounded-3xl bg-pad px-2.5 py-1.5 text-on-pad lg:hidden">
              <Button
                variant="ghost"
                onClick={() => setPhoneDetails(true)}
                className="rounded-2xl text-on-pad hover:not-disabled:bg-pad-deep"
              >
                {t("panes.backlinkCount", { count: backlinksOf(note, world).length })}
              </Button>
              <Button
                variant="ghost"
                onClick={openGraph}
                className="rounded-2xl text-on-pad hover:not-disabled:bg-pad-deep"
              >
                {t("panes.seeGraph")}
              </Button>
            </div>
            <Sheet side="right" open={phoneDetails} onOpenChange={setPhoneDetails}>
              <Sheet.Content
                closeLabel={common("actions.close")}
                className="w-[min(24rem,calc(100vw-2*var(--sheet-gap)))]"
              >
                <Sheet.Header>
                  <Sheet.Title>{t("panes.label")}</Sheet.Title>
                </Sheet.Header>
                {detailPanel}
              </Sheet.Content>
            </Sheet>
          </>
        ) : (
          <ScrollArea className="min-h-0 flex-1">
            <div className="flex min-h-full items-center justify-center py-6">
              <NibEmpty
                pose="ink"
                title={listNotes.length ? t("title") : t("firstNote")}
                text={t("emptyBody")}
              >
                <Button onClick={() => void newNote()}>{t("new")}</Button>
                <Button variant="outline" onClick={() => importRef.current?.click()}>
                  <Icon icon={FileImportIcon} />
                  {t("actions.import")}
                </Button>
              </NibEmpty>
            </div>
          </ScrollArea>
        )}
      </div>

      <NoteSwitcher
        open={switcher}
        onOpenChange={setSwitcher}
        notes={world.notes}
        vaultLabel={vaultLabel}
        onOpen={(id) => open(id)}
        onCreate={(title) => void newNote(title)}
      />
      <ShortcutsDialog open={shortcuts} onOpenChange={setShortcuts} />
    </div>
  );
}

interface WorkspaceMenuControls {
  onDetails?: () => void;
  onSwitcher: () => void;
  onBack: () => void;
  onForward: () => void;
  onGraph: () => void;
  onShortcuts: () => void;
}

interface WorkspaceMenuProps extends WorkspaceMenuControls {
  note: Note | null;
  vaults: Vault[];
  onOpenTab: () => void;
  onDeleted: () => void;
}

function WorkspaceMenu({ note, vaults, onOpenTab, onDeleted, ...controls }: WorkspaceMenuProps) {
  return note ? (
    <ActiveNoteMenu
      note={note}
      vaults={vaults}
      onOpenTab={onOpenTab}
      onDeleted={onDeleted}
      {...controls}
    />
  ) : (
    <NoteMore {...controls} />
  );
}

function NoteMore({
  actions,
  onDetails,
  onSwitcher,
  onBack,
  onForward,
  onGraph,
  onShortcuts,
}: WorkspaceMenuControls & { actions?: MenuAction[] }) {
  const { t } = useTranslation("notes");
  return (
    <Menu>
      <Menu.Trigger
        aria-label={t("actions.more")}
        title={t("actions.more")}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          !actions?.length && "md:hidden",
        )}
      >
        <Icon icon={MoreHorizontalIcon} />
      </Menu.Trigger>
      <Menu.Content align="end">
        <Menu.Group className="md:hidden">
          <Menu.Item onClick={onSwitcher}>
            <Icon icon={Note01Icon} />
            {t("actions.quickSwitcher")}
          </Menu.Item>
          <Menu.Item onClick={onBack}>
            <Icon icon={ArrowLeft01Icon} className="rtl:rotate-180" />
            {t("actions.back")}
          </Menu.Item>
          <Menu.Item onClick={onForward}>
            <Icon icon={ArrowRight01Icon} className="rtl:rotate-180" />
            {t("actions.forward")}
          </Menu.Item>
          <Menu.Item onClick={onGraph}>
            <Icon icon={HierarchyCircle01Icon} />
            {t("actions.graph")}
          </Menu.Item>
          <Menu.Item onClick={onShortcuts}>
            <Icon icon={KeyboardIcon} />
            {t("actions.shortcuts")}
          </Menu.Item>
        </Menu.Group>
        {onDetails ? (
          <Menu.Item onClick={onDetails} className="lg:hidden">
            <Icon icon={SidebarRightIcon} />
            {t("panes.show")}
          </Menu.Item>
        ) : null}
        {actions ? <MenuActions actions={actions} /> : null}
      </Menu.Content>
    </Menu>
  );
}

function ActiveNoteMenu({
  note,
  vaults,
  onOpenTab,
  onDeleted,
  ...controls
}: Omit<WorkspaceMenuProps, "note"> & { note: Note }) {
  const { actions, dialogs } = useNoteActions(note, vaults, { onOpenTab, onDeleted });
  return (
    <>
      <NoteMore {...controls} actions={actions} />
      {dialogs}
    </>
  );
}

/** Obsidian's inline title: rename the note where you read its name. */
function NoteTitle({ note, autoFocus }: { note: Note; autoFocus: boolean }) {
  const { t } = useTranslation("notes");
  // Keyed by id and title, so a rename elsewhere starts it afresh.
  const [title, setTitle] = useState(note.title);
  const commit = async () => {
    const wanted = title.trim();
    if (!wanted || wanted === note.title) return setTitle(note.title);
    const got = await renameNote(note.id, wanted);
    setTitle(got);
  };
  return (
    <input
      id="note-title"
      aria-label={t("titleLabel")}
      autoFocus={autoFocus}
      onFocus={(event) => autoFocus && event.currentTarget.select()}
      value={title}
      onChange={(event) => setTitle(event.target.value)}
      onBlur={() => void commit()}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        } else if (event.key === "Escape") {
          setTitle(note.title);
          event.currentTarget.blur();
        }
      }}
      className="w-full min-w-0 bg-transparent text-[2rem] leading-tight font-bold tracking-tight outline-none placeholder:text-muted-foreground focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring sm:text-[2.55rem]"
      placeholder={t("untitled")}
    />
  );
}

/** The editor for one note, saving what is typed a moment after typing stops. */
function EditorPane({
  note,
  editorRef,
  world,
  resolves,
  onOpenLink,
}: {
  note: Note;
  editorRef: React.Ref<NoteEditorHandle>;
  world: () => CompletionWorld;
  resolves: (link: NoteLink) => boolean;
  onOpenLink: (link: NoteLink) => void;
}) {
  const { t } = useTranslation("notes");
  const pending = useRef<{ id: string; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const next = pending.current;
    pending.current = null;
    if (next) void saveNoteBody(next.id, next.text);
  }, []);

  // Switching notes or leaving the page saves what is waiting.
  useEffect(() => flush, [note.id, flush]);
  useEffect(() => {
    window.addEventListener("beforeunload", flush);
    return () => window.removeEventListener("beforeunload", flush);
  }, [flush]);

  return (
    <NoteEditor
      ref={editorRef}
      docId={note.id}
      value={note.body}
      label={t("editorLabel")}
      placeholder={t("placeholder")}
      world={world}
      resolves={resolves}
      onOpenLink={onOpenLink}
      onChange={(text) => {
        pending.current = { id: note.id, text };
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(flush, 400);
      }}
    />
  );
}
