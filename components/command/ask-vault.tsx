import { BubbleChatIcon, Copy01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { Chat, useChat } from "@ai-sdk/react";
import { DefaultChatTransport, generateId } from "ai";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { AssistantMessage } from "@/components/chat/assistant-message";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import type { ChatMessage } from "@/lib/chat/types";
import { saveChat } from "@/lib/db/messages";
import { createNote } from "@/lib/db/notes";
import {
  activeModel,
  contextCharsFor,
  credentialsFor,
  effortFor,
  getSettings,
} from "@/lib/db/settings";
import { getChunks } from "@/lib/db/sources";
import { store } from "@/lib/db/store";
import { currentVaultId, vaultOf } from "@/lib/db/vaults";
import { selectPassages, stripCitations } from "@/lib/grounding/passages";
import { routes } from "@/lib/routes";

const transport = new DefaultChatTransport<ChatMessage>({ api: "/api/chat" });

/** The body of a question asked across every selected source in the current vault. */
async function requestFor(question: string) {
  const settings = await getSettings();
  const model = activeModel(settings);
  if (!model) throw new Error("no-model");
  const vaultId = currentVaultId();
  const notebooks = new Set(
    (await store().listNotebooks()).filter((nb) => vaultOf(nb) === vaultId).map((nb) => nb.id),
  );
  const sources = (await store().listAllSources()).filter(
    (source) => source.selected && notebooks.has(source.notebookId),
  );
  const chunks = await getChunks(sources.map((source) => source.id));
  return {
    mode: "sources" as const,
    model,
    credentials: credentialsFor(settings, model.provider),
    effort: effortFor(settings, model.provider),
    passages: selectPassages({
      sources,
      chunks,
      budget: contextCharsFor(settings, model.provider),
      query: question,
    }),
    visuals: false,
    language: settings.answerLanguage,
  };
}

/**
 * "Ask your vault": the question typed in the command palette, answered from
 * the sources of every notebook in the current vault, with citations. The
 * answer can be kept as a note or carried on as a chat in a notebook.
 */
export function AskVault({ question, onClose }: { question: string; onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [chat] = useState(() => new Chat<ChatMessage>({ transport }));
  const { messages, status, error, sendMessage, regenerate } = useChat<ChatMessage>({ chat });
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void requestFor(question)
      .then((body) => {
        if (alive) void sendMessage({ text: question }, { body });
      })
      .catch((failure: unknown) => {
        if (!alive) return;
        setProblem(
          failure instanceof Error && failure.message === "no-model"
            ? t("command.ask.noModel")
            : String(failure),
        );
      });
    return () => {
      alive = false;
      void chat.stop();
    };
    // Asked once, when the panel opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answer = messages.findLast((message) => message.role === "assistant");
  const text = answer
    ? answer.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n")
    : "";
  const done = status === "ready" && text.length > 0;
  const passages = answer?.metadata?.passages ?? [];

  /** The notebook most of the cited passages come from. */
  async function mainNotebook(): Promise<string | undefined> {
    const counts = new Map<string, number>();
    for (const passage of passages) {
      const source = await store().getSource(passage.sourceId);
      if (source) counts.set(source.notebookId, (counts.get(source.notebookId) ?? 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  }

  async function saveNote() {
    const note = await createNote({
      vaultId: currentVaultId(),
      title: question.slice(0, 80),
      body: `${stripCitations(text).trim()}\n`,
      createdBy: "user",
    });
    onClose();
    toast.success(t("command.ask.saved"));
    void navigate(`${routes.home}?view=notes&note=${encodeURIComponent(note.id)}`);
  }

  async function continueChat() {
    const notebookId = await mainNotebook();
    if (!notebookId) return;
    await saveChat({ id: generateId(), notebookId }, messages);
    onClose();
    void navigate(`${routes.notebook(notebookId)}?tab=chat`);
  }

  async function openPassage(passage: { sourceId: string; chunkId: string }) {
    const source = await store().getSource(passage.sourceId);
    if (!source) return;
    onClose();
    void navigate(
      `${routes.notebook(source.notebookId)}?source=${passage.sourceId}&passage=${encodeURIComponent(passage.chunkId)}`,
    );
  }

  return (
    <div className="flex max-h-[min(60vh,32rem)] flex-col gap-3 overflow-y-auto p-4">
      <p className="text-xs font-medium text-muted-foreground">{t("command.ask.heading")}</p>
      <p className="text-[0.9375rem] font-medium">{question}</p>
      {problem || error ? (
        <p className="text-sm text-destructive">{problem ?? error?.message}</p>
      ) : answer ? (
        <AssistantMessage
          message={answer}
          streaming={status === "streaming" || status === "submitted"}
          isLast
          onRetry={() => void requestFor(question).then((body) => regenerate({ body }))}
          onOpenPassage={(passage) => void openPassage(passage)}
          avatar={null}
        />
      ) : (
        <p className="animate-pulse text-sm text-muted-foreground motion-reduce:animate-none">
          {t("command.ask.reading")}
        </p>
      )}
      {done ? (
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <Button size="sm" shape="pill" onClick={() => void saveNote()}>
            <Icon icon={Note01Icon} size={15} />
            {t("command.ask.saveNote")}
          </Button>
          {passages.length > 0 ? (
            <Button size="sm" shape="pill" variant="outline" onClick={() => void continueChat()}>
              <Icon icon={BubbleChatIcon} size={15} />
              {t("command.ask.continue")}
            </Button>
          ) : null}
          <Button
            size="sm"
            shape="pill"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(stripCitations(text).trim());
              toast.success(t("command.ask.copied"));
            }}
          >
            <Icon icon={Copy01Icon} size={15} />
            {t("command.ask.copy")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
