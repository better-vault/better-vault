import { Download01Icon, FolderOpenIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { ArtBadge, CardArt, WrittenSheet } from "@/components/chat/card-art";
import { CardButton, ChatCard, type ChatCardState } from "@/components/chat/chat-card";
import { Icon } from "@/components/icon";
import type { ChatMessage } from "@/lib/chat/types";
import { downloadVaultFile } from "@/lib/db/files";
import { store } from "@/lib/db/store";
import { fileNameFor } from "@/lib/files/build";
import { fileKindOf } from "@/lib/files/kinds";
import type { CreateFileInput, CreateFileOutput } from "@/lib/files/tools";

type ToolPart = Extract<ChatMessage["parts"][number], { toolCallId: string }>;

/** How long the button says "Downloaded". */
const DOWNLOADED_MS = 2000;

/**
 * A file the AI makes, in the chat and in bot threads: a sheet of paper with
 * the format's badge. Its lines fill in while the file is written; then it
 * asks (Make it / Not now), and once saved it can be downloaded or found in
 * the Vault.
 */
export function FileApprovalCard({
  part,
  onAnswer,
}: {
  part: ToolPart;
  onAnswer: (approved: boolean) => Promise<void>;
}) {
  const { t } = useTranslation("chat");
  const navigate = useNavigate();
  const [answering, setAnswering] = useState<"make" | "decline" | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  useEffect(() => {
    if (!downloaded) return;
    const timer = setTimeout(() => setDownloaded(false), DOWNLOADED_MS);
    return () => clearTimeout(timer);
  }, [downloaded]);

  const input = (part.input ?? {}) as Partial<CreateFileInput>;
  const pending = part.state === "input-available";
  const output =
    part.state === "output-available"
      ? (part.output as CreateFileOutput)
      : part.state === "output-error"
        ? ({ ok: false, error: part.errorText } as CreateFileOutput)
        : null;
  const format = input.format ?? "pdf";
  const name = input.name ? fileNameFor({ name: input.name, format }) : "";
  const separator = t("files.separator");
  const facts = [
    t(`files.formats.${format}`),
    input.slides?.length ? t("files.slides", { count: input.slides.length }) : "",
    input.sheets?.length ? t("files.sheets", { count: input.sheets.length }) : "",
    input.folder ? t("files.inFolder", { folder: input.folder }) : "",
  ].filter(Boolean);

  const state: Exclude<ChatCardState, "done"> = output
    ? output.ok
      ? "ready"
      : output.error
        ? "failed"
        : "declined"
    : pending && answering !== "make"
      ? "ask"
      : "doing";
  const detail = {
    doing: t("files.writing"),
    ask: facts.join(separator),
    ready: [t(`files.formats.${format}`), t("files.saved")].join(separator),
    failed: output && !output.ok ? t("files.failed", { error: output.error ?? "" }) : "",
    declined: t("files.declined"),
  }[state];

  const answer = async (approved: boolean) => {
    setAnswering(approved ? "make" : "decline");
    try {
      await onAnswer(approved);
    } finally {
      setAnswering(null);
    }
  };

  const download = async () => {
    if (!output?.ok) return;
    const file = await store().getFile(output.fileId);
    if (!file) return;
    await downloadVaultFile(file);
    setDownloaded(true);
  };

  return (
    <ChatCard
      role="group"
      aria-label={state === "ask" ? t("files.needsOk") : t("files.title")}
      state={state}
      name={name || t("files.title")}
      detail={detail}
      art={
        <CardArt>
          <WrittenSheet className="@max-md:h-40" />
          <ArtBadge kind={fileKindOf(name || `file.${format}`)} />
        </CardArt>
      }
      actions={
        state === "ask" ? (
          <>
            <CardButton
              look="text"
              disabled={answering !== null}
              onClick={() => void answer(false)}
            >
              {t("files.notNow")}
            </CardButton>
            <CardButton look="main" disabled={answering !== null} onClick={() => void answer(true)}>
              {t("files.make")}
            </CardButton>
          </>
        ) : state === "ready" ? (
          <>
            <CardButton
              look="icon"
              aria-label={t("files.showInVault")}
              title={t("files.showInVault")}
              onClick={() => navigate("/?view=vault")}
            >
              <Icon icon={FolderOpenIcon} size={17} />
            </CardButton>
            {downloaded ? (
              <span
                role="status"
                className="flex h-9 items-center gap-1.75 ps-2.75 pe-3.5 text-sm font-medium text-success"
              >
                <Icon icon={Tick02Icon} size={17} />
                {t("files.downloaded")}
              </span>
            ) : (
              <CardButton look="main" className="ps-2.75" onClick={() => void download()}>
                <Icon icon={Download01Icon} size={17} />
                {t("files.download")}
              </CardButton>
            )}
          </>
        ) : null
      }
    />
  );
}
