import {
  Add01Icon,
  BotIcon,
  FlashIcon,
  Calendar03Icon,
  Clock01Icon,
  Note01Icon,
  MagicWand01Icon,
  Delete02Icon,
  FolderOpenIcon,
  GridViewIcon,
  MoreHorizontalIcon,
  PencilEdit01Icon,
  Search01Icon,
  Settings01Icon,
  SidebarLeftIcon,
} from "@hugeicons/core-free-icons";
import { useState, type DragEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Avatar } from "@/components/account/avatar";
import { Logo } from "@/components/brand/logo";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { Menu } from "@/components/panelui/menu";
import { SettingsSheet } from "@/components/settings/settings-sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { openCommandPalette } from "@/lib/command";
import { useProfile } from "@/lib/db/profile";
import { shortcutKeys } from "@/lib/platform";
import type { Notebook, Vault } from "@/lib/db/database";
import {
  DEFAULT_VAULT,
  createVault,
  deleteVault,
  setCurrentVault,
  updateVault,
} from "@/lib/db/vaults";
import { itemColor } from "@/lib/notebooks/colors";
import { notebookIcon } from "@/lib/notebooks/icons";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { MenuActions, type MenuAction } from "@/components/common/action-menu";
import { ContextMenu, ContextMenuTrigger } from "@/components/common/context-menu";
import { NOTEBOOK_DRAG, useDropTarget } from "./home-cards";
import { NotebookDialog } from "./notebook-dialog";
import { useVaultName } from "./vault-name";

/**
 * What the page shows: everything in the vault (by folder), its recent
 * notebooks or the calendar. "vault" is "all" reached by choosing the vault
 * in the sidebar, so the sidebar highlights the vault row, not "Notebooks".
 */
export type HomeSection =
  "all" | "vault" | "recents" | "calendar" | "bot" | "automations" | "notes" | "skills";

interface VaultSidebarProps {
  vaults: Vault[];
  vault: Vault;
  /** The current vault's pinned notebooks. */
  pinned: Notebook[];
  section: HomeSection;
  onSection: (section: HomeSection) => void;
  /** Moves dropped notebooks to the top of the vault. */
  onDropCards: (event: DragEvent) => void;
}

/** One row: a page, a vault. The one shown is a pill in the page's ink. */
const row =
  "flex h-8.5 w-full min-w-0 cursor-pointer items-center gap-2.75 rounded-[0.625rem] px-2.25 text-start text-sm font-medium text-foreground/65 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-foreground aria-[current=page]:text-background";
const rowFolded = "size-9 justify-center px-0";
const roundButton =
  "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition-colors hover:bg-foreground/9 focus-visible:ring-2 focus-visible:ring-ring";

const foldedKey = "better-vault:sidebar-folded";
const readFolded = () => {
  try {
    return localStorage.getItem(foldedKey) === "1";
  } catch {
    return false;
  }
};

/**
 * The side panel of the notebooks page: one row for each page, then the vaults,
 * and the profile at the foot, which opens Settings. The chosen vault shows its
 * pinned notebooks under it. It stands on the frame, with no edge of its own,
 * and folds to a column of icons.
 */
export function VaultSidebar({
  vaults,
  vault,
  pinned,
  section,
  onSection,
  onDropCards,
}: VaultSidebarProps) {
  const { t } = useTranslation("home");
  const { t: tNotes } = useTranslation("notes");
  const { t: tSettings } = useTranslation("settings");
  const { t: tAutomations } = useTranslation("automations");
  const profile = useProfile();
  const [creating, setCreating] = useState(false);
  const [folded, setFolded] = useState(readFolded);
  const drop = useDropTarget(onDropCards);

  const fold = (next: boolean) => {
    setFolded(next);
    try {
      localStorage.setItem(foldedKey, next ? "1" : "0");
    } catch {
      // Storage can be blocked; the choice then lasts for this page only.
    }
  };

  const pages: { id: HomeSection; label: string; icon: typeof Clock01Icon }[] = [
    { id: "recents", label: t("vaults.recent"), icon: Clock01Icon },
    { id: "all", label: t("vaults.all"), icon: GridViewIcon },
    { id: "notes", label: tNotes("title"), icon: Note01Icon },
    { id: "skills", label: tNotes("skillsTitle"), icon: MagicWand01Icon },
    { id: "calendar", label: t("calendar.title"), icon: Calendar03Icon },
    { id: "bot", label: t("bot.title"), icon: BotIcon },
    { id: "automations", label: tAutomations("title"), icon: FlashIcon },
  ];
  const foldLabel = t(folded ? "vaults.expand" : "vaults.collapse");

  return (
    <aside
      data-bv="sidebar"
      data-size={folded ? "icons" : "full"}
      aria-label={t("vaults.sidebar")}
      className={cn("hidden shrink-0 flex-col md:flex", folded ? "w-15" : "w-64")}
    >
      {/* A minimum height, not a fixed one: on macOS the window buttons' room is added above. */}
      <div
        data-window-bar
        className={cn(
          "flex shrink-0 items-center pt-2",
          folded ? "flex-col gap-1.5 pt-4.5 pb-4" : "mb-3.5 min-h-13.5 gap-0.5 ps-4 pe-3",
        )}
      >
        <Logo size={26} />
        {folded ? null : (
          <span className="ms-2 min-w-0 flex-1 truncate text-[0.9375rem] font-semibold tracking-tight">
            {t("vaults.appTitle")}
          </span>
        )}
        <button
          type="button"
          onClick={openCommandPalette}
          aria-label={t("vaults.search")}
          title={`${t("vaults.search")} (${shortcutKeys("k").join(" ")})`}
          className={cn(roundButton, folded && "mt-1.5")}
        >
          <Icon icon={Search01Icon} size={18} />
        </button>
        <button
          type="button"
          onClick={() => fold(!folded)}
          aria-expanded={!folded}
          aria-label={foldLabel}
          title={foldLabel}
          className={roundButton}
        >
          <Icon icon={SidebarLeftIcon} size={18} className="rtl:-scale-x-100" />
        </button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className={cn("flex flex-col px-2 pb-3", folded && "items-center")}>
          <nav aria-label={t("vaults.library")} className="flex flex-col gap-0.5">
            {pages.map((page) => (
              <button
                key={page.id}
                type="button"
                aria-current={section === page.id ? "page" : undefined}
                aria-label={folded ? page.label : undefined}
                title={folded ? page.label : undefined}
                onClick={() => onSection(page.id)}
                {...(page.id === "all" ? drop.props : {})}
                className={cn(
                  row,
                  folded && rowFolded,
                  page.id === "all" && drop.over && "ring-1 ring-primary",
                )}
              >
                <Icon icon={page.icon} size={folded ? 18 : 17} className="shrink-0" />
                {folded ? null : <span className="min-w-0 truncate">{page.label}</span>}
              </button>
            ))}
          </nav>

          <section
            aria-label={t("vaults.label")}
            className={cn("flex flex-col gap-0.5", folded ? "mt-3 border-t pt-3" : "mt-5.5")}
          >
            {folded ? null : (
              <div className="mb-0.5 flex h-7.5 items-center ps-2.25 pe-1.5">
                <h2 className="flex-1 text-[0.8125rem] text-foreground/65">{t("vaults.label")}</h2>
                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  aria-label={t("vaults.new")}
                  title={t("vaults.new")}
                  className={cn(roundButton, "size-6 bg-foreground/9 hover:bg-foreground/16")}
                >
                  <Icon icon={Add01Icon} size={14} />
                </button>
              </div>
            )}
            {vaults.map((each) => {
              const active = each.id === vault.id && section === "vault";
              return (
                <VaultRow
                  key={each.id}
                  vault={each}
                  current={each.id === vault.id}
                  active={active}
                  folded={folded}
                  pinned={active && !folded ? pinned : []}
                  onChoose={() => {
                    setCurrentVault(each.id);
                    onSection("vault");
                  }}
                />
              );
            })}
          </section>
        </div>
      </ScrollArea>

      <div className={cn("p-2", folded && "flex justify-center")}>
        <SettingsSheet
          trigger={
            <Button
              variant="ghost"
              aria-label={tSettings("title")}
              title={folded ? tSettings("title") : undefined}
              className={cn(
                "h-12.5 justify-start gap-2.5 rounded-xl text-start hover:bg-foreground/6",
                folded ? "w-12.5 justify-center px-0" : "w-full ps-1.75 pe-2.75",
              )}
            >
              <Avatar profile={profile} size={34} className="bg-sky text-on-pad" />
              {folded ? null : (
                <>
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    <span className="truncate text-sm font-semibold">
                      {profile?.name || tSettings("title")}
                    </span>
                    <span className="truncate text-xs font-normal text-foreground/65">
                      {t("vaults.onDevice")}
                    </span>
                  </span>
                  <Icon icon={Settings01Icon} size={18} className="text-foreground/65" />
                </>
              )}
            </Button>
          }
        />
      </div>

      <NotebookDialog
        open={creating}
        onOpenChange={setCreating}
        mode="create"
        folders={[]}
        initial={{ title: "", icon: "notebook" }}
        labels={{
          title: t("vaults.createTitle"),
          description: t("vaults.createDescription"),
          submit: t("vaults.create"),
          placeholder: t("vaults.untitled"),
        }}
        onSubmit={async ({ title, icon, color }) => {
          const id = await createVault({ name: title, icon, color });
          setCurrentVault(id);
          onSection("vault");
        }}
      />
    </aside>
  );
}

/** A vault: chosen, it is the page shown, with its menu and its pinned notebooks. */
function VaultRow({
  vault,
  current,
  active,
  folded,
  pinned,
  onChoose,
}: {
  vault: Vault;
  /** The vault the page is in; its name keeps the page's ink. */
  current: boolean;
  /** The vault itself is the page shown (not a section inside it). */
  active: boolean;
  /** The sidebar is a column of icons. */
  folded: boolean;
  /** The notebooks listed under it. */
  pinned: Notebook[];
  onChoose: () => void;
}) {
  const { t } = useTranslation("home");
  const { t: tCommon } = useTranslation();
  const vaultName = useVaultName();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const name = vaultName(vault);
  const actions: MenuAction[] = [
    // The vault that is open already has nothing to open.
    ...(active
      ? []
      : [
          {
            kind: "item",
            id: "open",
            label: tCommon("actions.open"),
            icon: FolderOpenIcon,
            onSelect: onChoose,
          } satisfies MenuAction,
        ]),
    {
      kind: "item",
      id: "edit",
      label: t("vaults.edit"),
      icon: PencilEdit01Icon,
      onSelect: () => setEditing(true),
    },
    ...(vault.id !== DEFAULT_VAULT
      ? [
          { kind: "separator", id: "s1" } satisfies MenuAction,
          {
            kind: "item",
            id: "delete",
            label: t("vaults.delete"),
            icon: Delete02Icon,
            destructive: true,
            onSelect: () => setDeleting(true),
          } satisfies MenuAction,
        ]
      : []),
  ];
  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger className="relative flex items-center">
          <button
            type="button"
            aria-current={active ? "page" : current ? "location" : undefined}
            aria-label={folded ? name : undefined}
            title={folded ? name : undefined}
            onClick={onChoose}
            className={cn(
              row,
              folded && rowFolded,
              current && "text-foreground",
              active && !folded && "pe-9",
            )}
          >
            <Icon
              icon={notebookIcon(vault.icon ?? "notebook")}
              size={folded ? 18 : 17}
              className={cn(
                "shrink-0",
                // Only a vault that was given a colour has one: nothing else shows it.
                vault.color && !active && [itemColor(vault.color).tile, "bg-transparent"],
              )}
            />
            {folded ? null : <span className="min-w-0 truncate">{name}</span>}
          </button>
          {active && !folded ? (
            <Menu>
              <Menu.Trigger
                aria-label={t("vaults.menu")}
                title={t("vaults.menu")}
                className="absolute end-1.5 flex size-6 cursor-pointer items-center justify-center rounded-full text-background outline-none hover:bg-background/12 focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-background/12"
              >
                <Icon icon={MoreHorizontalIcon} size={16} />
              </Menu.Trigger>
              <Menu.Content align="end">
                <MenuActions actions={actions} />
              </Menu.Content>
            </Menu>
          ) : null}
        </ContextMenuTrigger>
        <Menu.Content sideOffset={0}>
          <MenuActions actions={actions} />
        </Menu.Content>
      </ContextMenu>
      {pinned.length > 0 ? (
        <ul aria-label={t("vaults.pinned", { name })} className="mt-0.5 mb-1.5 flex flex-col">
          {pinned.map((notebook) => (
            <li key={notebook.id}>
              <Link
                to={routes.notebook(notebook.id)}
                draggable
                onDragStart={(event) => event.dataTransfer.setData(NOTEBOOK_DRAG, notebook.id)}
                className={cn(row, "h-8 gap-2.25 ps-9.25")}
              >
                <Icon icon={notebookIcon(notebook.icon)} size={16} className="shrink-0" />
                <span className="min-w-0 truncate">{notebook.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <NotebookDialog
        open={editing}
        onOpenChange={setEditing}
        mode="edit"
        folders={[]}
        initial={{ title: name, icon: vault.icon ?? "notebook", color: vault.color }}
        labels={{
          title: t("vaults.editTitle"),
          submit: t("vaults.create"),
          placeholder: t("vaults.untitled"),
        }}
        onSubmit={({ title, icon, color }) => updateVault(vault.id, { name: title, icon, color })}
      />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t("vaults.deleteTitle", { name })}
        body={t("vaults.deleteBody")}
        confirmLabel={t("vaults.deleteConfirm")}
        onConfirm={() => deleteVault(vault.id)}
      />
    </>
  );
}
