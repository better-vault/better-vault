import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { getToolName, isToolUIPart } from "ai";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { CardButton, ChatCard } from "@/components/chat/chat-card";
import { Icon } from "@/components/icon";
import type { BotToolName } from "@/lib/bot/tools";
import { outputOf, readTotals, type ToolPart } from "@/lib/bot/turn";
import type { ChatMessage } from "@/lib/chat/types";
import type { Bot } from "@/lib/db/types";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { BotArt } from "./approval-card";
import { useBotActivity } from "./bot-runtime";

export function isToolPart(part: ChatMessage["parts"][number]): part is ToolPart {
  return isToolUIPart(part);
}

const failed = (part: ToolPart) => typeof outputOf(part)?.error === "string";

/** One step in words: "Searched sources for …", "Read Cell biology, chapter 9". */
function useStepText() {
  const { t } = useTranslation("bot");
  return (part: ToolPart) => {
    const name = getToolName(part) as BotToolName;
    const input = (part.input ?? {}) as Record<string, string | undefined>;
    const title = outputOf(part)?.title;
    const text =
      (name === "read_source" || name === "read_note") && typeof title === "string"
        ? t(`tools.${name}_titled`, { title })
        : t(`tools.${name}` as "tools.list_notebooks", {
            query: input.query ?? "",
            name: input.name ?? "",
            source: input.source ?? "",
          });
    return failed(part) ? `${text} · ${t("tools.failed")}` : text;
  };
}

/**
 * What the bot read before it answered, as one quiet line with no card,
 * since nothing here needs an answer: "Read 1 source and 2 notes". It opens
 * to the list of steps, and names the step at work while they run.
 */
export function StepsRow({ parts }: { parts: ToolPart[] }) {
  const { t, i18n } = useTranslation("bot");
  const stepText = useStepText();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const working = parts.findLast((part) => outputOf(part) === null);
  const totals = readTotals(parts);
  const read = (["sources", "notes", "skills"] as const)
    .filter((kind) => totals[kind] > 0)
    .map((kind) => t(`steps.${kind}`, { count: totals[kind] }));
  const summary = working
    ? stepText(working)
    : read.length > 0
      ? t("steps.read", {
          list: new Intl.ListFormat(i18n.language, { type: "conjunction" }).format(read),
        })
      : parts.length === 1
        ? stepText(parts[0])
        : t("steps.looked", { count: parts.length });
  const single = parts.length === 1 && summary === stepText(parts[0]);

  const line = (
    <>
      <span aria-hidden data-working={working ? "" : undefined} className="steps-fan">
        <span className="bg-peach" />
        <span className="bg-sky" />
        <span className="bg-pad-deep" />
      </span>
      <span className="truncate">{summary}</span>
    </>
  );
  const row = "flex h-8 max-w-full items-center gap-2.25 text-sm text-muted-foreground";
  if (working || single)
    return (
      <p role={working ? "status" : undefined} className={row}>
        {line}
      </p>
    );
  return (
    <div className="max-w-full">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          row,
          "cursor-pointer rounded-lg pe-1.5 transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        {line}
        <Icon
          icon={ArrowDown01Icon}
          size={15}
          className={cn(
            "-ms-0.75 shrink-0 transition-transform motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <ul id={listId} className="flex flex-col gap-1 ps-10.25 pb-1 text-sm text-muted-foreground">
          {parts.map((part) => (
            <li key={part.toolCallId} className="wrap-anywhere">
              {stepText(part)}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** A task handed to another bot: that bot, what it is doing, and a way to its chat. */
export function AskedBotCard({ part, bots }: { part: ToolPart; bots: Bot[] }) {
  const { t } = useTranslation("bot");
  const navigate = useNavigate();
  const name = ((part.input ?? {}) as { bot?: string }).bot ?? "";
  const output = outputOf(part);
  const target = bots.find((bot) => bot.name.toLowerCase() === name.trim().toLowerCase());
  const activity = useBotActivity(target?.id);
  const error = typeof output?.error === "string" ? output.error : null;
  // Its own chat keeps the question; once answered there, this only says that it asked.
  const asked = output?.pendingApproval === true;
  const state = !output ? "doing" : error ? "failed" : asked ? "ready" : "done";
  return (
    <ChatCard
      state={state}
      name={target?.name ?? name}
      detail={
        !output
          ? t("asked.working")
          : error
            ? t("approval.failed", { error })
            : asked
              ? activity === "waiting"
                ? t("asked.waiting")
                : t("asked.waited")
              : t("asked.answered")
      }
      art={
        target ? (
          <BotArt avatar={target.avatar} mood={state === "doing" ? "thinking" : "idle"} />
        ) : (
          <span className="w-4" />
        )
      }
      actions={
        target && output ? (
          <CardButton
            look="quiet"
            onClick={() => navigate(`${routes.home}?view=bot&bot=${encodeURIComponent(target.id)}`)}
          >
            {t("approval.open.create_bot")}
          </CardButton>
        ) : null
      }
    />
  );
}
