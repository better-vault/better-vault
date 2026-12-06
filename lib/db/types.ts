// The rows better-vault stores, in IndexedDB on the web and SQLite on desktop.

import type { ModelRef } from "@/lib/ai/catalog";
import type { ChatMessage } from "@/lib/chat/types";
import type { PluginManifest, PluginPermission } from "@/lib/plugins/manifest";
import type { SourceFormat, SourceKind } from "@/lib/sources/formats";
import type { StudioToolId } from "@/studio/tools";

export interface Notebook {
  id: string;
  title: string;
  /** Its icon's key in `lib/notebooks/icons.ts`; the default icon when missing. */
  icon?: string;
  /** A colour token name from `lib/notebooks/colors.ts`. */
  color?: string;
  /** The folder it is in; at the top level when missing or null. */
  folderId?: string | null;
  /** The vault it is in; the default vault when missing. */
  vaultId?: string;
  /** Kept at the top of its vault's sidebar. */
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
}

/**
 * A vault: a space of its own on the notebooks page, with its own notebooks
 * and folders (like a workspace). Rows saved before vaults have no `vaultId`
 * and belong to the default vault, whose id is `default`.
 */
export interface Vault {
  id: string;
  /** Empty for the default vault until it is renamed; shown translated. */
  name: string;
  /** An icon key from `lib/notebooks/icons.ts`. */
  icon?: string;
  /** A colour token name from `lib/notebooks/colors.ts`. */
  color?: string;
  /** Its place in the vault switcher. */
  order: number;
  createdAt: number;
  updatedAt: number;
}

/**
 * A note: Markdown written in Obsidian's style, kept in a vault. Its body
 * can link to other notes, notebooks and sources, in any vault, with
 * `[[wikilinks]]`. `tags`, `aliases` and `links` are read from the body each
 * time it is saved (`lib/notes/syntax.ts`), so backlinks and the graph need
 * no table of their own.
 */
export interface Note {
  id: string;
  vaultId: string;
  title: string;
  body: string;
  /** The notebook it was written from, if any (the Studio's Notes tool). */
  notebookId?: string | null;
  /** A folder path inside the vault's notes, like "Projects/2026"; empty at the top. */
  folder: string;
  tags: string[];
  aliases: string[];
  links: NoteLink[];
  pinned?: boolean;
  /** MCP client name or bot id. Absent when the person created the note. */
  createdBy?: string;
  /** MCP client name or bot id. Absent when the person last edited the note. */
  updatedBy?: string;
  createdAt: number;
  updatedAt: number;
}

/** A `[[link]]` or `![[embed]]` in a note's body, as written. */
export interface NoteLink {
  /** `nb:` points at a notebook, `src:` at a source; anything else at a note. */
  kind: "note" | "notebook" | "source";
  /** The name written, without the prefix, heading, block or alias. May hold `Vault/`. */
  target: string;
  heading?: string;
  block?: string;
  alias?: string;
  embed: boolean;
}

/**
 * A skill: instructions for AI agents, kept as Markdown with `name` and
 * `description` frontmatter (the SKILL.md format), in a vault. Chats can
 * use them, and agents read and edit them through the desktop app's MCP server.
 */
export interface Skill {
  id: string;
  vaultId: string;
  name: string;
  description: string;
  /** The instructions, without the frontmatter. */
  body: string;
  /** Who changed it last: "you", or the name of the MCP client. */
  updatedBy: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * A file kept loose in a vault (a PDF the AI made, say), shown on the Vault
 * page beside folders and notebooks. Its bytes live in the blobs table, under
 * `blobId`; the row holds what the page lists.
 */
export interface VaultFile {
  id: string;
  vaultId: string;
  /** The folder it is in; none for the vault's top level. */
  folderId?: string;
  /** The file's name, with its extension. */
  name: string;
  mime: string;
  size: number;
  blobId: string;
  /** Who made it: "you", "ai" (the notebook chat), or a bot's id. */
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * An installed plugin (lib/plugins/manifest.ts): its manifest, its files and
 * whether the user turned it on. Its panels may use only the permissions
 * granted when it was turned on.
 */
export interface Plugin {
  /** The manifest's id. */
  id: string;
  manifest: PluginManifest;
  /** Its files by path, as text. */
  files: Record<string, string>;
  enabled: boolean;
  /** What the user allowed when turning it on: some or all of the manifest's permissions. */
  granted: PluginPermission[];
  /** Who installed or last updated it: "you", or the name of the MCP client. */
  updatedBy: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * An entry in the calendar: kloq's `CalEvent` (components/kloq), stored as
 * it is. Timed entries hold offset-qualified instants, all-day entries
 * date-only ones with an exclusive end (RFC 5545).
 */
export interface CalendarEntry {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay?: boolean;
  [field: string]: unknown;
}

/**
 * A bot: a persona with an avatar that keeps one ongoing thread. Bots read the
 * vault through tools that run in the app, ask before they change anything,
 * and a bot that may delegate can hand a task to the others.
 */
export interface Bot {
  id: string;
  name: string;
  /** What it does, shown under its name ("Keeps your calendar"). */
  title: string;
  /** Its persona and standing instructions, given to the model with every message. */
  instructions: string;
  avatar: BotAvatar;
  /** Its own model; the app's model when missing. */
  model?: ModelRef;
  /** Whether it may hand tasks to the other bots. */
  canDelegate: boolean;
  /** Whether it may make new bots (after the user's OK); like `canDelegate` when missing. */
  canCreateBots?: boolean;
  /** What it may read and change; everything (changes after an OK) when missing. */
  access?: BotAccess;
  /** Shown as a large tile at the top of the roster. */
  pinned: boolean;
  /** Its place in the roster. */
  order: number;
  /** The starter bot it was made from, if any. */
  starter?: string;
  /** The start of its thread's last message, for the roster. */
  preview?: string;
  createdAt: number;
  updatedAt: number;
}

/** What a bot may use. "write" changes still wait for the user's OK. */
export interface BotAccess {
  /** Notebooks and their sources. */
  notebooks: boolean;
  notes: "none" | "read" | "write";
  calendar: "none" | "read" | "write";
  /** Saved as a boolean before skills could be written: `true` reads as "write". */
  skills: "none" | "read" | "write";
  /** Only this vault's notebooks, notes and skills; every vault when missing. */
  vault?: string;
}

/** How a bot's character looks: its colour and what it wears (ids from `lib/bot/look.ts`). */
export interface BotAvatar {
  /** A colour token name from `lib/bot/colors.ts`. */
  color: string;
  head?: string;
  face?: string;
  neck?: string;
  /** Saved before the character: a shape, read as a look by `botLook`. */
  shape?: string;
}

/** One message of a bot's thread. Ids are `${botId}:${messageId}`. */
export interface BotMessage {
  id: string;
  botId: string;
  /** The message's place in the thread. */
  createdAt: number;
  message: ChatMessage;
}

/** A folder on the notebooks page. Folders can hold folders. */
export interface Folder {
  id: string;
  name: string;
  /** The folder it is in; at the top level when null. */
  parentId: string | null;
  /** The vault it is in; the default vault when missing. */
  vaultId?: string;
  color?: string;
  createdAt: number;
  updatedAt: number;
}

/** A file kept with a notebook, such as an audio overview's sound. */
export interface StoredBlob {
  id: string;
  notebookId: string;
  /** The output it belongs to; deleted with it. */
  outputId?: string;
  /** The source it belongs to (a picture from a PDF); deleted with it. */
  sourceId?: string;
  mime: string;
  data: Uint8Array;
  createdAt: number;
}

export type { SourceFormat, SourceKind };

export interface Source {
  id: string;
  notebookId: string;
  title: string;
  kind: SourceKind;
  /** The page a web source was read from. */
  url?: string;
  /** The name of an uploaded file. */
  fileName?: string;
  /** What the file or page was (CSV, Word document, YouTube video…), for its icon and label. */
  format?: SourceFormat;
  /** The source as plain text. */
  text: string;
  /**
   * Pictures taken from a PDF, in reading order, kept as files (`blobs`).
   * Each sits after the character `at` of `text`: the end of its page.
   */
  images?: SourceImage[];
  charCount: number;
  /** Only selected sources are given to the model. */
  selected: boolean;
  createdAt: number;
}

export interface SourceImage {
  blobId: string;
  /** Where in the text it belongs: a character offset. */
  at: number;
  width: number;
  height: number;
}

/** A passage of a source, used for retrieval and citations. */
export interface Chunk {
  id: string;
  notebookId: string;
  sourceId: string;
  index: number;
  text: string;
}

/** One chat in a notebook. A notebook can have many. */
export interface Conversation {
  id: string;
  notebookId: string;
  /** The first question, shortened, until the user renames it. */
  title: string;
  createdAt: number;
  updatedAt: number;
}

export interface StoredMessage {
  id: string;
  notebookId: string;
  conversationId: string;
  /** The message's place in its conversation. */
  createdAt: number;
  message: ChatMessage;
}

export type OutputStatus = "generating" | "ready" | "error";

/** One Studio result, such as a quiz or a mind map. */
export interface StudioOutput {
  id: string;
  notebookId: string;
  toolId: string;
  title: string;
  status: OutputStatus;
  /** The options chosen in the tool's dialog. */
  options: unknown;
  sourceIds: string[];
  /** The tool's output, shaped by its schema. Set when `status` is `ready`. */
  data?: unknown;
  error?: string;
  model?: ModelRef;
  createdAt: number;
  updatedAt: number;
}

export interface SettingRow {
  key: string;
  value: unknown;
}

/**
 * What starts an automation: a time of day on some days of the week, a
 * source added to one of its notebooks, or a calendar entry coming up.
 */
export type AutomationTrigger =
  | {
      kind: "schedule";
      /** Days of the week, 0 for Sunday; every day when empty. */
      days: number[];
      /** The local time, "HH:MM". */
      time: string;
    }
  | {
      kind: "source";
      /** Which sources count: any, or only files of one sort. */
      sources: "any" | "pdf" | "link" | "video";
    }
  | {
      kind: "calendar";
      /** How many days before the entry it runs. */
      daysBefore: number;
      /** A word the entry's title must hold, such as "exam"; any entry when empty. */
      match: string;
    };

/** One time an automation ran, or wants to and waits for the person's OK. */
export interface AutomationRun {
  id: string;
  /** When it was started, or asked for. */
  at: number;
  status: "waiting" | "running" | "done" | "failed" | "skipped";
  notebookId: string;
  /** The sources it was made from. */
  sourceIds: string[];
  /** What started it, in words ("Monday 8:00", "Added: Chapter 9"). */
  reason: string;
  outputId?: string;
  noteId?: string;
  error?: string;
}

/**
 * Something that happens on its own (lib/automations): when its trigger
 * fires, it makes a Studio output in its notebooks, and can keep a report as
 * a note too. It runs in the page while the app is open, on this device.
 */
export interface Automation {
  id: string;
  name: string;
  /** The sentence it was made from, when it was described rather than filled in. */
  prompt?: string;
  trigger: AutomationTrigger;
  /** The Studio tool it runs, with that tool's options. */
  tool: StudioToolId;
  options: unknown;
  /** For a report: also saved as a note in the notebook's vault. */
  asNote?: boolean;
  /** What the output should be about; everything when empty. */
  focus: string;
  /** Its notebooks; all of them when empty. */
  notebooks: string[];
  /** "new": only sources added since it last ran; "all": every selected source. */
  scope: "new" | "all";
  /** The chat model that writes it; the prompt bar's when absent. */
  model?: ModelRef;
  /** Each run waits for the person's OK before it starts. */
  askFirst: boolean;
  enabled: boolean;
  /** Everything up to this time has been looked at: sources, entries and schedules. */
  checkedAt: number;
  /** The latest runs, newest first. */
  runs: AutomationRun[];
  createdAt: number;
  updatedAt: number;
}
