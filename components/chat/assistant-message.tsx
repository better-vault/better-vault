import { RepeatIcon } from "@hugeicons/core-free-icons";
import { getToolName, isToolUIPart } from "ai";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import { Message } from "@/components/panelui/message";
import { sourceFormatOf } from "@/lib/sources/formats";
import { sourceReferences } from "@/lib/chat/references";
import type { ChatMessage, PassageRef } from "@/lib/chat/types";
import { stripCitations } from "@/lib/grounding/passages";

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};
import { AnswerAvatar } from "@/components/bot/answer-avatar";
import { FileApprovalCard } from "@/components/files/file-approval-card";
import type { BotAvatar as BotLook } from "@/lib/db/types";
import { AnswerReferences, SearchStatus, type Reference } from "./answer-references";
import { LitSourceProvider } from "./lit-source";
import { Markdown } from "./markdown";
import { isVisualPart, VisualPart } from "./visual/visual-part";

const SEARCH_TOOLS = new Set(["web_search", "google_search"]);

type FilePart = Extract<ChatMessage["parts"][number], { toolCallId: string }>;

interface AssistantMessageProps {
  /** The character shown once the answer is finished; none when `null`. */
  avatar?: BotLook | null;
  message: ChatMessage;
  streaming: boolean;
  isLast: boolean;
  onRetry: () => void;
  onOpenPassage: (passage: PassageRef) => void;
  /** Makes or declines a file the AI asked to make. */
  onAnswerFile?: (toolCallId: string, approved: boolean) => Promise<void>;
}

/** An answer: the sources it read or searched, the text with citations, and actions. */
export function AssistantMessage({
  avatar,
  message,
  streaming,
  isLast,
  onRetry,
  onOpenPassage,
  onAnswerFile,
}: AssistantMessageProps) {
  const { t } = useTranslation("chat");
  const { t: tSources } = useTranslation("sources");
  const passages = useMemo(() => message.metadata?.passages ?? [], [message.metadata?.passages]);
  const text = message.parts
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("\n\n");
  // Text and visuals in the order the model wrote them; runs of text join up.
  const blocks = useMemo(() => {
    const out: (
      | { kind: "text"; text: string }
      | { kind: "visual"; part: ChatMessage["parts"][number] }
      | { kind: "file"; part: FilePart }
    )[] = [];
    for (const part of message.parts) {
      if (part.type === "text") {
        const last = out.at(-1);
        if (last?.kind === "text") last.text += `\n\n${part.text}`;
        else out.push({ kind: "text", text: part.text });
      } else if (isToolUIPart(part) && isVisualPart(part)) {
        out.push({ kind: "visual", part });
      } else if (isToolUIPart(part) && getToolName(part) === "create_file") {
        out.push({ kind: "file", part });
      }
    }
    return out;
  }, [message.parts]);
  const hasVisual = blocks.some((block) => block.kind === "visual");
  const files = blocks.flatMap((block) => (block.kind === "file" ? [block.part] : []));

  const web = useMemo(() => {
    const references: Reference[] = [];
    const seen = new Set<string>();
    for (const part of message.parts) {
      if (part.type === "source-url" && !seen.has(part.url)) {
        seen.add(part.url);
        const host = hostOf(part.url);
        references.push({
          key: part.url,
          numbers: [],
          title: part.title || host,
          place: host,
          format: "web",
          href: part.url,
        });
      }
    }
    const searches = message.parts.filter(
      (part) => isToolUIPart(part) && SEARCH_TOOLS.has(getToolName(part)),
    );
    const pending = searches.find(
      (part) => isToolUIPart(part) && part.state !== "output-available",
    );
    const input =
      pending && isToolUIPart(pending)
        ? (pending.input as { query?: unknown } | undefined)
        : undefined;
    return {
      references,
      searching: streaming && (pending !== undefined || (searches.length > 0 && !text)),
      query: typeof input?.query === "string" ? input.query : undefined,
    };
  }, [message.parts, streaming, text]);

  const notebook = useMemo(
    () =>
      sourceReferences(text, passages).map<Reference>(({ passage, numbers }) => ({
        key: passage.sourceId,
        numbers,
        title: passage.title,
        place: tSources(`formats.${sourceFormatOf(passage)}`),
        format: sourceFormatOf(passage),
        onOpen: () => onOpenPassage(passage),
      })),
    [passages, text, tSources, onOpenPassage],
  );
  const references = streaming
    ? []
    : [...notebook, ...(message.metadata?.mode === "web" ? web.references : [])];

  const answer = (
    <LitSourceProvider>
      <Message from="assistant" streaming={streaming && text !== ""}>
        <Message.Content className="gap-3">
          {message.metadata?.mode === "web" && web.searching ? (
            <SearchStatus
              label={
                web.query ? t("sources.searchingFor", { query: web.query }) : t("sources.searching")
              }
            />
          ) : null}
          {text || hasVisual ? (
            <Message.Bubble>
              <Message.BubbleContent className="flex flex-col gap-3">
                {blocks.map((block, at) =>
                  block.kind === "file" ? null : block.kind === "text" ? (
                    <Markdown
                      key={at}
                      text={block.text}
                      passages={passages}
                      onCite={onOpenPassage}
                      bare
                    />
                  ) : isToolUIPart(block.part) ? (
                    <VisualPart key={block.part.toolCallId} part={block.part} />
                  ) : null,
                )}
              </Message.BubbleContent>
            </Message.Bubble>
          ) : streaming && !web.searching ? (
            <Message.Status>
              {passages.length > 0 ? t("status.reading") : t("status.thinking")}
            </Message.Status>
          ) : null}
          {files.map((part) => (
            <FileApprovalCard
              key={part.toolCallId}
              part={part}
              onAnswer={(approved) =>
                onAnswerFile?.(part.toolCallId, approved) ?? Promise.resolve()
              }
            />
          ))}
          {text ? <AnswerReferences references={references} /> : null}
          {!streaming && text ? (
            <Message.Actions aria-label={t("actions.label")} reveal={isLast ? "always" : "hover"}>
              <Message.Action
                label={t("actions.copy")}
                copiedLabel={t("actions.copied")}
                copy={() => stripCitations(text)}
              />
              {isLast ? (
                <Message.Action label={t("actions.retry")} onClick={onRetry}>
                  <Icon icon={RepeatIcon} />
                </Message.Action>
              ) : null}
            </Message.Actions>
          ) : null}
        </Message.Content>
      </Message>
    </LitSourceProvider>
  );
  if (avatar === undefined || avatar === null) return answer;
  // The character sits beside the answer, at its top, as in messaging apps;
  // its column stays while the answer streams, so the text does not move.
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex w-11 shrink-0 justify-center">
        {!streaming && (text || hasVisual) ? <AnswerAvatar avatar={avatar} fresh={isLast} /> : null}
      </div>
      <div className="min-w-0 flex-1">{answer}</div>
    </div>
  );
}
