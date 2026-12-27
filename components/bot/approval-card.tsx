import { MagicWand01Icon, Note01Icon, NoteAddIcon, ViewIcon } from "@hugeicons/core-free-icons";
import { getToolName } from "ai";
import { lazy, Suspense, useId, useState, type ReactNode } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import {
  ArtBadge,
  CardArt,
  cardSurface,
  Line,
  Sheet,
  WrittenSheet,
} from "@/components/chat/card-art";
import { CardButton, ChatCard, type ChatCardState } from "@/components/chat/chat-card";
import { Markdown } from "@/components/chat/markdown";
import { useVaultName } from "@/components/home/vault-name";
import { Icon } from "@/components/icon";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { accessSummary } from "@/lib/bot/access";
import type { BotToolInput } from "@/lib/bot/tools";
import { eventSpan, lineCount, outputOf, type ToolPart } from "@/lib/bot/turn";
import { useNote } from "@/lib/db/notes";
import type { BotAvatar as BotLook } from "@/lib/db/types";
import { useCurrentVault, useVaults } from "@/lib/db/vaults";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { BotAvatar } from "./bot-avatar";

const NotePreview = lazy(() => import("./note-preview"));

/** The changes a bot asks to make here; a file has its own card. */
type RequestName =
  | "create_note"
  | "append_to_note"
  | "add_calendar_event"
  | "create_bot"
  | "add_skills"
  | "create_skill";

/** One change, in words and in a picture. */
interface Request {
  name: string;
  /** What it is, before it is made. */
  detail: string;
  /** Where it is, once made. */
  done: string;
  art: ReactNode;
  /** All of what would be saved, to read before saying yes. */
  text?: ReactNode;
  /** Opens what was made. */
  open?: () => void;
}

/** Paper in one of Nib's grounds, with writing in the same ink. */
const tinted =
  "[--vault-shade:var(--on-pad)] [--vault-sheet-ink:color-mix(in_oklab,var(--on-pad)_22%,transparent)]";
/** On a phone the buttons sit under the name, so the page is longer. */
const tall = "@max-md:h-40";

function NoteArt({ adds = false }: { adds?: boolean }) {
  return (
    <CardArt>
      <WrittenSheet className={cn("bg-peach", tinted, tall)}>
        {adds ? (
          <>
            <Line className="bg-info" />
            <Line className="w-[70%] bg-info" />
          </>
        ) : null}
      </WrittenSheet>
      <ArtBadge icon={adds ? NoteAddIcon : Note01Icon} />
    </CardArt>
  );
}

function SkillArt({ several = false }: { several?: boolean }) {
  return (
    <CardArt>
      {several ? (
        <Sheet
          className={cn(
            "start-3.25 top-4.5 -rotate-13 bg-sky group-hover/card:-translate-y-0.75 group-hover/card:-rotate-17",
            tinted,
            tall,
          )}
        >
          <Line heading />
          <Line />
        </Sheet>
      ) : null}
      <WrittenSheet
        className={cn(
          "bg-pad",
          tinted,
          tall,
          several && "start-7 rotate-3 group-hover/card:rotate-5",
        )}
      />
      <ArtBadge icon={MagicWand01Icon} className="start-13.5" />
    </CardArt>
  );
}

/** A page torn off a calendar, with the event's own day. */
function DayArt({ date, language }: { date: Date | null; language: string }) {
  return (
    <CardArt>
      <Sheet className={cn("top-3.25 w-13.5 items-center gap-0 p-0", tall)}>
        <span className="flex h-4.5 w-full shrink-0 items-center justify-center bg-destructive text-[0.625rem] font-bold text-(--vault-sheet)">
          {date?.toLocaleDateString(language, { weekday: "short" })}
        </span>
        <span className="text-[1.6875rem] leading-10 font-semibold tracking-tighter text-(--vault-shade) tabular-nums">
          {date?.toLocaleDateString(language, { day: "numeric" }) ?? "?"}
        </span>
      </Sheet>
    </CardArt>
  );
}

export function BotArt({
  avatar,
  mood = "idle",
}: {
  avatar: BotLook;
  mood?: "idle" | "thinking" | "happy";
}) {
  return (
    <CardArt>
      <BotAvatar
        avatar={avatar}
        size={86}
        mood={mood}
        className="absolute start-0.75 -top-0.5 transition-transform duration-250 group-hover/card:-translate-y-1 motion-reduce:transition-none"
      />
    </CardArt>
  );
}

/** "Thu 31 Dec, 14:00 – 14:45", or the days of an all-day event. */
function whenOf(input: Partial<BotToolInput<"add_calendar_event">>, language: string) {
  const span = eventSpan(input);
  if (!span) return input.start ?? "";
  const day = { weekday: "short", day: "numeric", month: "short" } as const;
  return new Intl.DateTimeFormat(
    language,
    span.allDay ? day : { ...day, hour: "numeric", minute: "2-digit" },
  ).formatRange(span.from, span.to);
}

const two = (value: number) => String(value).padStart(2, "0");
const dayParam = (date: Date) =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

const commas = (t: TFunction<"bot">, parts: (string | undefined)[]) =>
  parts.filter(Boolean).join(t("approval.separator"));

/** What a tool call asks for, ready to draw. `vault` is the one the bot is limited to. */
function useRequest(part: ToolPart, vault: string | undefined): Request {
  const { t, i18n } = useTranslation("bot");
  const navigate = useNavigate();
  const vaults = useVaults();
  const vaultName = useVaultName();
  const current = useCurrentVault(vaults);
  const tool = getToolName(part) as RequestName;
  const raw = (part.input ?? {}) as Record<string, unknown>;
  const output = outputOf(part);
  const isNote = tool === "create_note" || tool === "append_to_note";
  const noteId = isNote ? ((output?.id ?? raw.id) as string | undefined) : undefined;
  const note = useNote(noteId);
  const nameOf = (id: string | undefined) => {
    const found = vaults?.find((each) => each.id === id);
    return found ? vaultName(found) : "";
  };

  switch (tool) {
    case "create_note":
    case "append_to_note": {
      const adds = tool === "append_to_note";
      const input = raw as Partial<BotToolInput<"create_note"> & BotToolInput<"append_to_note">>;
      const body = (adds ? input.text : input.body) ?? "";
      const place = note ? nameOf(note.vaultId) : (input.vault ?? nameOf(vault ?? current));
      return {
        name: input.title ?? note?.title ?? "",
        detail: adds
          ? t("approval.detail.append_to_note", { count: lineCount(body) })
          : t("approval.detail.create_note", { vault: place }),
        done: adds
          ? t("approval.made.append_to_note")
          : t("approval.made.create_note", { vault: place }),
        art: <NoteArt adds={adds} />,
        text: body.trim() ? (
          <Suspense fallback={null}>
            <NotePreview body={body} vaultId={note?.vaultId ?? vault ?? current} />
          </Suspense>
        ) : undefined,
        open: note
          ? () => navigate(`${routes.home}?view=notes&note=${encodeURIComponent(note.id)}`)
          : undefined,
      };
    }
    case "add_calendar_event": {
      const input = raw as Partial<BotToolInput<"add_calendar_event">>;
      const span = eventSpan(input);
      const when = whenOf(input, i18n.language);
      return {
        name: input.title ?? "",
        detail: commas(t, [when, span?.allDay ? t("approval.allDay") : "", input.location]),
        done: t("approval.made.add_calendar_event", { when }),
        art: <DayArt date={span?.from ?? null} language={i18n.language} />,
        text: input.description?.trim() ? <Markdown text={input.description} /> : undefined,
        open: span
          ? () => navigate(`${routes.home}?view=calendar&date=${dayParam(span.from)}`)
          : undefined,
      };
    }
    case "create_bot": {
      const input = raw as Partial<BotToolInput<"create_bot">>;
      const access = accessSummary({
        notebooks: input.notebooks ?? true,
        notes: input.notes ?? "read",
        calendar: input.calendar ?? "read",
        skills: input.skills ?? "read",
      }).map((key) => t(`access.summary.${key}` as "access.summary.notes"));
      const id = output?.id as string | undefined;
      return {
        name: input.name ?? "",
        detail: access.length
          ? t("approval.detail.create_bot", { access: commas(t, access) })
          : t("access.summary.nothing"),
        done: t("approval.made.create_bot"),
        art: (
          <BotArt
            avatar={{
              color: input.color ?? "chart-2",
              head: input.head,
              face: input.face,
              neck: input.neck,
            }}
            mood={output?.ok === true ? "happy" : "idle"}
          />
        ),
        text: input.instructions?.trim() ? (
          <>
            {input.title ? <p className="mb-2 font-semibold">{input.title}</p> : null}
            <Markdown text={input.instructions} />
          </>
        ) : undefined,
        open: id
          ? () => navigate(`${routes.home}?view=bot&bot=${encodeURIComponent(id)}`)
          : undefined,
      };
    }
    case "add_skills": {
      const input = raw as Partial<BotToolInput<"add_skills">>;
      const names = input.names ?? [];
      return {
        name: commas(t, names),
        detail: t("approval.detail.add_skills", {
          count: names.length,
          source: input.source ?? "",
        }),
        done: t("approval.made.add_skills"),
        art: <SkillArt several />,
        open: () => navigate(`${routes.home}?view=skills`),
      };
    }
    case "create_skill": {
      const input = raw as Partial<BotToolInput<"create_skill">>;
      return {
        name: input.name ?? "",
        detail: input.description?.trim() || t("approval.create_skill"),
        done: t("approval.made.create_skill"),
        art: <SkillArt />,
        text: input.body?.trim() ? <Markdown text={input.body} /> : undefined,
        open: () => navigate(`${routes.home}?view=skills`),
      };
    }
  }
}

/** The whole text of a change, under its row. */
function WholeText({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div id={id} className="overflow-hidden rounded-[0.875rem] bg-panel">
      <ScrollArea className="[&>[data-slot=scroll-area-viewport]]:max-h-80">
        <div className="px-5 py-4 text-sm">{children}</div>
      </ScrollArea>
    </div>
  );
}

function ReadFirst({
  open,
  controls,
  onOpenChange,
}: {
  open: boolean;
  controls: string;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation("bot");
  return (
    <CardButton
      look="icon"
      aria-label={t("approval.readFirst")}
      title={t("approval.readFirst")}
      aria-expanded={open}
      aria-controls={controls}
      onClick={() => onOpenChange(!open)}
    >
      <Icon icon={ViewIcon} size={17} />
    </CardButton>
  );
}

/**
 * A change the bot wants to make: a picture of the thing itself, its name,
 * and buttons that say what happens (Save note, Add event). The eye opens
 * all of the text first. Once answered, it says where the thing is.
 */
export function ApprovalCard({
  part,
  vault,
  answering,
  onAnswer,
}: {
  part: ToolPart;
  /** The one vault the bot may use, if it is limited to one. */
  vault?: string;
  /** The answer just given, while it is carried out. */
  answering?: boolean;
  onAnswer: (approved: boolean) => void;
}) {
  const { t } = useTranslation("bot");
  const textId = useId();
  const [reading, setReading] = useState(false);
  const tool = getToolName(part) as RequestName;
  const request = useRequest(part, vault);
  const output = outputOf(part);
  const error = typeof output?.error === "string" ? output.error : null;

  const state: ChatCardState = output
    ? error
      ? "failed"
      : output.ok === true
        ? "done"
        : "declined"
    : part.state === "input-available" && !answering
      ? "ask"
      : "doing";
  const detail = {
    ask: request.detail,
    doing: part.state === "input-streaming" ? t("approval.writing") : t(`approval.doing.${tool}`),
    ready: "",
    done: request.done,
    failed: t("approval.failed", { error: error ?? "" }),
    declined: t(`approval.not.${tool}`),
  }[state];
  const canRead = state === "ask" && request.text !== undefined;

  return (
    <ChatCard
      role="group"
      aria-label={state === "ask" ? t("approval.label") : t(`approval.${tool}`)}
      state={state}
      name={request.name || t(`approval.${tool}`)}
      detail={detail}
      art={request.art}
      actions={
        state === "ask" ? (
          <>
            {canRead ? (
              <ReadFirst open={reading} controls={textId} onOpenChange={setReading} />
            ) : null}
            <CardButton look="text" onClick={() => onAnswer(false)}>
              {t("approval.decline")}
            </CardButton>
            <CardButton look="main" onClick={() => onAnswer(true)}>
              {t(`approval.do.${tool}`)}
            </CardButton>
          </>
        ) : state === "done" && request.open ? (
          <CardButton look="quiet" onClick={request.open}>
            {t(`approval.open.${tool}`)}
          </CardButton>
        ) : null
      }
    >
      {canRead && reading ? <WholeText id={textId}>{request.text}</WholeText> : null}
    </ChatCard>
  );
}

/**
 * Several changes of one kind with one answer: each has a tick to leave it
 * out, and what is left out is told to the bot as a no.
 */
export function ApprovalGroup({
  parts,
  vault,
  onAnswer,
}: {
  parts: ToolPart[];
  vault?: string;
  onAnswer: (answers: { toolCallId: string; approved: boolean }[]) => void;
}) {
  const { t } = useTranslation("bot");
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const tool = getToolName(parts[0]) as RequestName;
  const chosen = parts.filter((part) => !left.has(part.toolCallId)).length;
  const answer = (approved: boolean) =>
    onAnswer(
      parts.map(({ toolCallId }) => ({
        toolCallId,
        approved: approved && !left.has(toolCallId),
      })),
    );
  return (
    <div role="group" aria-label={t("approval.label")} className="@container w-full max-w-xl">
      <div className={cn(cardSurface, "pt-1.5")}>
        {parts.map((part) => (
          <GroupRow
            key={part.toolCallId}
            part={part}
            vault={vault}
            chosen={!left.has(part.toolCallId)}
            onChosenChange={(next) =>
              setLeft((before) => {
                const after = new Set(before);
                if (next) after.delete(part.toolCallId);
                else after.add(part.toolCallId);
                return after;
              })
            }
          />
        ))}
        <div className="flex flex-wrap items-center justify-end gap-1 py-3.5 ps-5 pe-3.5">
          <span aria-live="polite" className="me-auto text-[0.8125rem] text-muted-foreground">
            {t("approval.chosen", { chosen, total: parts.length })}
          </span>
          <CardButton look="text" onClick={() => answer(false)}>
            {t("approval.decline")}
          </CardButton>
          <CardButton look="main" disabled={chosen === 0} onClick={() => answer(true)}>
            {t(`approval.many.${tool}`, { count: chosen })}
          </CardButton>
        </div>
      </div>
    </div>
  );
}

function GroupRow({
  part,
  vault,
  chosen,
  onChosenChange,
}: {
  part: ToolPart;
  vault?: string;
  chosen: boolean;
  onChosenChange: (chosen: boolean) => void;
}) {
  const { t } = useTranslation("bot");
  const textId = useId();
  const [reading, setReading] = useState(false);
  const request = useRequest(part, vault);
  const name = request.name || t(`approval.${getToolName(part) as RequestName}`);
  return (
    <div className="px-1.5">
      <div className="group/card flex h-15.5 items-center overflow-hidden pe-3">
        {/* The same picture as a card of its own, a little smaller. */}
        <span
          className={cn(
            "-ms-1.5 flex h-19 w-23 shrink-0 origin-top-left scale-80 self-start rtl:origin-top-right",
            !chosen && "opacity-50",
          )}
        >
          {request.art}
        </span>
        <span className="-ms-3 flex min-w-0 flex-1 flex-col pe-3">
          <span
            title={name}
            className={cn(
              "truncate text-[0.9375rem] leading-snug font-semibold",
              !chosen && "font-medium text-muted-foreground",
            )}
          >
            {name}
          </span>
          <span className="truncate text-[0.8125rem] leading-snug text-muted-foreground">
            {request.detail}
          </span>
        </span>
        {request.text ? (
          <ReadFirst open={reading} controls={textId} onOpenChange={setReading} />
        ) : null}
        <Checkbox
          checked={chosen}
          onCheckedChange={onChosenChange}
          aria-label={name}
          className="ms-2 size-5.5 rounded-[0.4375rem] border-foreground/35"
        />
      </div>
      {reading && request.text ? <WholeText id={textId}>{request.text}</WholeText> : null}
    </div>
  );
}
