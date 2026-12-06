import type { BackendMethod, TableName } from "@/lib/db/backend";

/** What a new version brings: its notes' first lines, and the download's size in bytes. */
export interface UpdateInfo {
  version: string;
  notes?: string[];
  size?: number;
}

/** Where the desktop app's updater is (desktop/src/updates.ts). */
export type UpdateState =
  /** Not checked yet, or updates are off (a development build). */
  | { status: "idle"; supported: boolean }
  | { status: "checking" }
  | { status: "upToDate"; checkedAt: number }
  /** A newer version is out; the person chooses to download it. */
  | ({ status: "available" } & UpdateInfo)
  | ({ status: "downloading"; percent: number } & UpdateInfo)
  /** Downloaded; a restart installs it. */
  | ({ status: "ready" } & UpdateInfo)
  | { status: "error"; message: string };

/** One call an agent made through MCP, for Settings → MCP. */
export interface McpActivity {
  client: string;
  tool: string;
  at: number;
}

/** What agents may change through MCP, one switch each in Settings → MCP. */
export type McpPermission =
  | "allowNotebooks"
  | "allowSources"
  | "allowNotes"
  | "allowSkills"
  | "allowCalendar"
  | "allowAutomations"
  | "allowPlugins";

/** The desktop app's MCP server (desktop/src/mcp/), as Settings → MCP shows it. */
export interface McpState extends Record<McpPermission, boolean> {
  enabled: boolean;
  running: boolean;
  port: number;
  url: string;
  token: string;
  /** Agents may only read: every permission is off. */
  readOnly: boolean;
  /** Vault script (beta): agents may run one sandboxed script instead of many tool calls. */
  vaultScript: boolean;
  /** With Vault script on, agents see only describe_app and the script tools. */
  vaultScriptOnly: boolean;
  /** Why it could not start, such as the port being taken. */
  error: string | null;
  activity: McpActivity[];
}

/**
 * What the desktop app's preload script (`desktop/src/preload.ts`) puts on
 * `window.betterVault`. On the web it is missing.
 */
export interface DesktopBridge {
  /** The desktop app's version. */
  version: string;
  /** The system it runs on (Node's `process.platform`), for shortcut labels. */
  platform: string;
  db: {
    /** Runs one backend method in the main process, against the SQLite file. */
    call(method: BackendMethod, args: unknown[]): Promise<unknown>;
    /** Called with the tables a write changed, from any window. Returns an unsubscribe. */
    onChange(listener: (tables: TableName[]) => void): () => void;
  };
  updates: {
    state(): Promise<UpdateState>;
    /** Called with every new state. Returns an unsubscribe. */
    onState(listener: (state: UpdateState) => void): () => void;
    check(): Promise<void>;
    download(): Promise<void>;
    /** Quits, installs the downloaded update and opens the app again. */
    install(): Promise<void>;
    /** Called when the app menu's "Check for Updates…" is chosen. Returns an unsubscribe. */
    onOpen(listener: () => void): () => void;
  };
  /** Signing in to a better-vault account in the system browser (desktop/src/account.ts). */
  account?: {
    /** Opens sign-in in the browser and resolves with the session token. */
    signIn(mode: "signin" | "signup"): Promise<string>;
  };
  mcp: {
    state(): Promise<McpState>;
    onState(listener: (state: McpState) => void): () => void;
    update(
      patch: Partial<
        Pick<
          McpState,
          "enabled" | "port" | "readOnly" | "vaultScript" | "vaultScriptOnly" | McpPermission
        >
      >,
    ): Promise<McpState>;
    regenerateToken(): Promise<McpState>;
  };
}

declare global {
  interface Window {
    betterVault?: DesktopBridge;
  }
}

/** The desktop bridge, or `undefined` in a browser or on the server. */
export function desktopBridge(): DesktopBridge | undefined {
  return typeof window === "undefined" ? undefined : window.betterVault;
}
