import { Book02Icon, Idea01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { AssistantMessage } from "@/components/chat/assistant-message";
import { useChatSession } from "@/components/chat/chat-provider";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Button } from "@/components/panelui/button";
import { Icon } from "@/components/icon";
import { Message } from "@/components/panelui/message";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSettings } from "@/lib/db/settings";
import { useSources } from "@/lib/db/sources";
import { useWorkspace } from "./workspace-context";

const SUGGESTIONS = ["summary", "questions", "terms", "plan"] as const;

/** The conversation with the notebook. */
export function ChatView() {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation();
  const chat = useChatSession();
  const settings = useSettings();
  const { readSource } = useWorkspace();
  const scroller = useRef<HTMLDivElement>(null);
  const last = chat.messages.at(-1);

  // Follows the answer as it is written, unless the reader has scrolled up.
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    if (element.scrollHeight - element.scrollTop - element.clientHeight < 240) {
      element.scrollTo({ top: element.scrollHeight });
    }
  }, [chat.messages]);

  if (chat.messages.length === 0) return <EmptyChat />;

  const retry = () =>
    chat
      .retry()
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : String(error)),
      );

  return (
    <ScrollArea data-bv="chat" className="h-full" viewportRef={scroller}>
      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pt-4 pb-56 sm:px-6">
        {chat.messages.map((message, at) =>
          message.role === "user" ? (
            <Message key={message.id} from="user">
              <Message.Content>
                <Message.Bubble>
                  <Message.BubbleContent className="whitespace-pre-wrap">
                    {message.parts
                      .flatMap((part) => (part.type === "text" ? [part.text] : []))
                      .join("\n")}
                  </Message.BubbleContent>
                </Message.Bubble>
              </Message.Content>
            </Message>
          ) : (
            <AssistantMessage
              key={message.id}
              avatar={settings?.answerAvatar ?? null}
              message={message}
              streaming={chat.status === "streaming" && at === chat.messages.length - 1}
              isLast={at === chat.messages.length - 1}
              onRetry={retry}
              onOpenPassage={(passage) => readSource(passage.sourceId, passage.chunkId)}
              onAnswerFile={chat.answerFile}
            />
          ),
        )}
        {chat.status === "submitted" && last?.role === "user" ? (
          <Message from="assistant">
            <Message.Content>
              <Message.Status>{t("status.thinking")}</Message.Status>
            </Message.Content>
          </Message>
        ) : null}
        {chat.status === "error" && chat.error ? (
          <div role="alert" className="rounded-2xl bg-muted/60">
            <NibEmpty
              pose={navigator.onLine ? "puzzled" : "sleep"}
              size="s"
              title={tCommon(navigator.onLine ? "status.error" : "status.offline")}
              text={t("error", { error: chat.error.message })}
            >
              <Button size="sm" variant="outline" onClick={retry}>
                {t("actions.retry")}
              </Button>
            </NibEmpty>
          </div>
        ) : null}
      </div>
    </ScrollArea>
  );
}

function EmptyChat() {
  const { t } = useTranslation("chat");
  const chat = useChatSession();
  const { notebook, setAddSourceOpen } = useWorkspace();
  const sources = useSources(notebook.id);
  const selected = sources?.filter((source) => source.selected).length ?? 0;

  if (!sources) return null;
  return (
    <ScrollArea className="h-full">
      <NibEmpty
        pose="fetch"
        title={t("empty.title")}
        text={selected === 0 ? t("empty.noSources") : t("empty.body", { count: selected })}
        className="min-h-full pb-48"
      >
        {selected === 0 ? (
          <Button size="lg" onClick={() => setAddSourceOpen(true)}>
            <Icon icon={Book02Icon} />
            {t("addSource")}
          </Button>
        ) : (
          SUGGESTIONS.map((key) => (
            <Button
              key={key}
              shape="pill"
              variant="outline"
              disabled={chat.status === "submitted" || chat.status === "streaming"}
              onClick={() =>
                chat
                  .send(t(`empty.suggestions.${key}`))
                  .catch((error: unknown) =>
                    toast.error(error instanceof Error ? error.message : String(error)),
                  )
              }
            >
              <Icon icon={Idea01Icon} size={16} className="text-chart-4" />
              {t(`empty.suggestions.${key}`)}
            </Button>
          ))
        )}
      </NibEmpty>
    </ScrollArea>
  );
}
