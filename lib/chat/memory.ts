export interface MemoryEntry {
  user_id: string;
  text: string;
}

export interface RecallOptions {
  text: string;
  mode?: "strict";
}

export interface RecalledMemory {
  id?: string;
  text: string;
  score?: number;
}

export interface RecallResult {
  memories: RecalledMemory[];
  context: string;
  raw: unknown;
}

export interface MemoryProvider {
  ingest(entry: MemoryEntry): Promise<void>;
  recall(options: RecallOptions): Promise<RecallResult>;
  close(): Promise<void>;
}

export interface LongMemoryOptions {
  store?: "sqlite";
  db_path?: string;
  tenant_id?: string;
  user_id?: string;
}

export const memoryProviderIds = ["none", "longmemory"] as const;
export type MemoryProviderId = (typeof memoryProviderIds)[number];

export const defaultMemoryProvider: MemoryProviderId = "none";

export interface MemoryProviderConfig {
  provider?: MemoryProviderId;
  longmemory?: LongMemoryOptions;
}

interface LongMemoryClient {
  ingest(entry: MemoryEntry): Promise<unknown>;
  recall(options: { text: string; mode: "strict" }): Promise<unknown>;
  close(): Promise<void>;
}

type UnknownRecord = Record<string, unknown>;

function recordOf(value: unknown): UnknownRecord | undefined {
  return value !== null && typeof value === "object" ? (value as UnknownRecord) : undefined;
}

function stringOf(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function numberOrUndefined(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function normalizedMemory(value: unknown): RecalledMemory | undefined {
  const item = recordOf(value);
  if (!item) return undefined;
  const node = recordOf(item.node);
  const content = recordOf(node?.content);
  const text =
    stringOf(content?.raw) ??
    stringOf(content?.original_text) ??
    stringOf(content?.summary) ??
    stringOf(item.text);
  if (!text) return undefined;
  return {
    id: stringOf(node?.id) ?? stringOf(item.id),
    text,
    score: numberOrUndefined(item.score),
  };
}

function normalizeRecall(raw: unknown): RecallResult {
  const result = recordOf(raw);
  const items = Array.isArray(result?.items) ? result.items : [];
  const context = recordOf(result?.context);
  return {
    memories: items
      .map(normalizedMemory)
      .filter((memory): memory is RecalledMemory => memory !== undefined),
    context: stringOf(context?.text) ?? "",
    raw,
  };
}

class LongMemoryProvider implements MemoryProvider {
  private readonly options: LongMemoryOptions;
  private client?: Promise<LongMemoryClient>;

  constructor(options: LongMemoryOptions) {
    this.options = Object.fromEntries(
      Object.entries(options).filter(([, value]) => value !== undefined),
    );
  }

  private load(): Promise<LongMemoryClient> {
    this.client ??= import("longmemory").then(({ createMemory }) =>
      createMemory(this.options as Parameters<typeof createMemory>[0]),
    ) as Promise<LongMemoryClient>;
    return this.client;
  }

  async ingest(entry: MemoryEntry): Promise<void> {
    const client = await this.load();
    await client.ingest(entry);
  }

  async recall(options: RecallOptions): Promise<RecallResult> {
    const client = await this.load();
    const raw = await client.recall({
      text: options.text,
      mode: options.mode ?? "strict",
    });
    return normalizeRecall(raw);
  }

  async close(): Promise<void> {
    if (!this.client) return;
    const client = await this.client;
    await client.close();
    this.client = undefined;
  }
}

export function createLongMemoryProvider(options: LongMemoryOptions = {}): MemoryProvider {
  return new LongMemoryProvider(options);
}

export async function createMemoryProvider(
  config: MemoryProviderConfig = {},
): Promise<MemoryProvider | null> {
  const provider = config.provider ?? defaultMemoryProvider;
  if (provider === "longmemory") return createLongMemoryProvider(config.longmemory);
  return null;
}
