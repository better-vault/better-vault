import { AiChat02Icon } from "@hugeicons/core-free-icons";
import { useTranslation } from "react-i18next";
import { BotAvatar } from "@/components/bot/bot-avatar";
import { Icon } from "@/components/icon";
import { ProviderIcon } from "@/components/provider-icon";
import type { ProviderId } from "@/lib/ai/catalog";
import type { Bot, Note } from "@/lib/db/types";
import { formatRelativeTime } from "@/lib/format";

export type NoteAuthors = ReadonlyMap<string, Bot>;

const brands = new Map<string, { provider: ProviderId; name: string }>([
  ["claude", { provider: "anthropic", name: "Claude" }],
  ["claude-code", { provider: "anthropic", name: "Claude" }],
  ["claude-cli", { provider: "anthropic", name: "Claude" }],
  ["anthropic", { provider: "anthropic", name: "Claude" }],
  ["codex", { provider: "openai", name: "Codex" }],
  ["codex-cli", { provider: "openai", name: "Codex" }],
  ["codex_cli_rs", { provider: "openai", name: "Codex" }],
  ["codex-cli-rs", { provider: "openai", name: "Codex" }],
  ["chatgpt", { provider: "openai", name: "ChatGPT" }],
  ["gemini", { provider: "google", name: "Gemini" }],
  ["gemini-cli", { provider: "google", name: "Gemini" }],
  ["opencode", { provider: "opencode", name: "OpenCode" }],
]);

export function useNoteAuthor(id: string | undefined, authors: NoteAuthors) {
  const { t } = useTranslation("notes");
  const bot = id ? authors.get(id) : undefined;
  const brand = brands.get(id?.trim().toLowerCase().replace(/\s+/g, "-") ?? "");
  const name = bot?.name ?? brand?.name ?? (id === "bot" ? t("author.bot") : id);
  return { bot, brand, name };
}

export function NoteAuthorMark({
  id,
  authors,
  size = 18,
}: {
  id: string;
  authors: NoteAuthors;
  size?: number;
}) {
  const { bot, brand } = useNoteAuthor(id, authors);
  if (bot) return <BotAvatar avatar={bot.avatar} size={size} still />;
  if (brand) return <ProviderIcon provider={brand.provider} size={size} />;
  return <Icon icon={AiChat02Icon} size={size} />;
}

export function AuthorChip({
  note,
  authors,
  createdBy,
}: {
  note: Note;
  createdBy: string;
  authors: NoteAuthors;
}) {
  const { t, i18n } = useTranslation("notes");
  const { name } = useNoteAuthor(createdBy, authors);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
      <span className="inline-flex min-w-0 items-center gap-2 rounded-xl bg-pad px-2.5 py-1.5 font-semibold text-on-pad">
        <NoteAuthorMark id={createdBy} authors={authors} />
        <span className="truncate">{t("author.by", { name })}</span>
      </span>
      <time dateTime={new Date(note.createdAt).toISOString()}>
        {formatRelativeTime(note.createdAt, i18n.language)}
      </time>
    </div>
  );
}

export function NoteEdited({
  time,
  author,
  authors,
}: {
  time: number;
  author?: string;
  authors: NoteAuthors;
}) {
  const { t, i18n } = useTranslation("notes");
  const { name } = useNoteAuthor(author, authors);
  const relative = formatRelativeTime(time, i18n.language);
  return (
    <time dateTime={new Date(time).toISOString()}>
      {author ? t("author.editedBy", { name, time: relative }) : t("updated", { time: relative })}
    </time>
  );
}
