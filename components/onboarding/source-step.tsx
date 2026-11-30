import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/panelui/button";
import { Input } from "@/components/panelui/input";
import { createNotebook, deleteNotebook, renameNotebook } from "@/lib/db/notebooks";
import type { Source } from "@/lib/db/types";
import { ACCEPTED_FILES, ingestFile, IngestError, ingestUrl } from "@/lib/sources/ingest";
import { cn } from "@/lib/utils";
import type { FirstNotebook } from "./onboarding";
import { createSample } from "./sample";

/** The library: drop a file anywhere in the room, choose one, paste a link or use the sample. */
export function SourceStep({ onDone }: { onDone: (made: FirstNotebook) => void }) {
  const { t } = useTranslation("common");
  const { t: tSources } = useTranslation("sources");
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const describe = (failure: unknown) => {
    if (failure instanceof IngestError)
      return failure.reason === "read"
        ? tSources("errors.read", { name: failure.subject, error: failure.detail })
        : tSources(`errors.${failure.reason}`, { name: failure.subject });
    return failure instanceof Error ? failure.message : String(failure);
  };

  /** Makes a notebook for the source, named after it; nothing is kept if reading fails. */
  const add = async (read: (notebookId: string) => Promise<Source>) => {
    setBusy(true);
    setError(null);
    const notebookId = await createNotebook(t("onboarding.source.notebook"));
    try {
      const source = await read(notebookId);
      await renameNotebook(notebookId, source.title);
      onDone({ notebookId, title: source.title });
    } catch (failure) {
      await deleteNotebook(notebookId);
      setError(describe(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="absolute inset-0"
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => event.currentTarget === event.target && setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const file = event.dataTransfer.files[0];
        if (file && !busy) void add((id) => ingestFile(id, file));
      }}
    >
      <div className={cn("onboarding-drop", over && "bg-bird")}>
        <i />
        <i />
        <i />
        <i />
        <h1 className="onboarding-title text-4xl sm:text-5xl lg:text-[3.5rem]">
          {t("onboarding.source.title")}
        </h1>
        <p className="mt-3 text-lg sm:text-xl" role="status">
          {busy ? t("onboarding.source.reading") : t("onboarding.source.body")}
        </p>
        {error ? (
          <p role="alert" className="mx-6 mt-2 text-base text-lamp">
            {error}
          </p>
        ) : null}
        {link === null ? (
          <div className="mx-auto mt-5 grid w-4/5 gap-2 sm:flex sm:w-auto sm:justify-center">
            <button
              type="button"
              disabled={busy}
              className="onboarding-option"
              onClick={() => input.current?.click()}
            >
              {t("onboarding.source.file")}
            </button>
            <button
              type="button"
              disabled={busy}
              className="onboarding-option"
              onClick={() => setLink("")}
            >
              {t("onboarding.source.link")}
            </button>
            <button
              type="button"
              disabled={busy}
              className="onboarding-option"
              data-main
              onClick={() => {
                setBusy(true);
                void createSample()
                  .then(({ notebookId, answer }) =>
                    onDone({ notebookId, title: t("onboarding.source.sampleTitle"), answer }),
                  )
                  .finally(() => setBusy(false));
              }}
            >
              {t("onboarding.source.sample")}
            </button>
          </div>
        ) : (
          <form
            className="mx-6 mt-5 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (link.trim()) void add((id) => ingestUrl(id, link.trim()));
            }}
          >
            <Input
              autoFocus
              type="url"
              value={link}
              placeholder="https://"
              aria-label={t("onboarding.source.link")}
              onChange={(event) => setLink(event.target.value)}
              onKeyDown={(event) => event.key === "Escape" && setLink(null)}
            />
            <Button
              type="submit"
              loading={busy}
              disabled={!link.trim()}
              className="h-11 bg-bird text-white"
            >
              {t("onboarding.source.add")}
            </Button>
          </form>
        )}
        <input
          ref={input}
          type="file"
          accept={ACCEPTED_FILES}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void add((id) => ingestFile(id, file));
          }}
        />
      </div>
    </div>
  );
}
