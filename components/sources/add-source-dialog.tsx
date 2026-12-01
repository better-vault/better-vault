import {
  CloudServerIcon,
  CloudUploadIcon,
  Globe02Icon,
  Link01Icon,
  TextIcon,
  YoutubeIcon,
} from "@hugeicons/core-free-icons";
import { useId, useRef, useState, useSyncExternalStore, type DragEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Field } from "@/components/common/field";
import { Segmented } from "@/components/common/segmented";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { Dialog } from "@/components/panelui/dialog";
import { Input } from "@/components/panelui/input";
import { Textarea } from "@/components/panelui/textarea";
import { SOURCE_EXTENSIONS } from "@/lib/sources/formats";
import { youTubeId } from "@/lib/sources/youtube";
import {
  ACCEPTED_FILES,
  IngestError,
  ingestFile,
  ingestText,
  ingestUrl,
} from "@/lib/sources/ingest";
import { CloudBrowser } from "@/components/storage/cloud-browser";
import { storageIds } from "@/lib/storage/catalog";
import { storageClient } from "@/lib/storage/clients";
import { googlePicker } from "@/lib/storage/clients/google-drive";
import { isStorageReady, useStorageSettings } from "@/lib/storage/settings";
import { cn } from "@/lib/utils";

export type AddSourceMode = "file" | "cloud" | "url" | "text";

interface AddSourceDialogProps {
  notebookId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode: AddSourceMode;
}

/** Adds sources from files, storage, a link (a web page or a YouTube video) or pasted text. */
export function AddSourceDialog({
  notebookId,
  open,
  onOpenChange,
  initialMode,
}: AddSourceDialogProps) {
  const { t } = useTranslation("sources");
  const { t: tCommon } = useTranslation();
  // Google's Picker opens over the dialog, outside it: a press or Escape there must not close it.
  const picking = useSyncExternalStore(googlePicker.subscribe, googlePicker.isOpen, () => false);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next || !googlePicker.isOpen() ? onOpenChange(next) : undefined)}
      dismissible={!picking}
      modal={!picking}
    >
      <Dialog.Content size="lg" closeLabel={tCommon("actions.close")}>
        <Dialog.Header title={t("addDialog.title")} description={t("addDialog.description")} />
        <AddSourceForm
          key={initialMode}
          notebookId={notebookId}
          initialMode={initialMode}
          onDone={() => onOpenChange(false)}
        />
      </Dialog.Content>
    </Dialog>
  );
}

function AddSourceForm({
  notebookId,
  onDone,
  initialMode,
}: {
  notebookId: string;
  onDone: () => void;
  initialMode: AddSourceMode;
}) {
  const { t } = useTranslation("sources");
  const { t: tCommon } = useTranslation();
  const formId = useId();
  const urlId = useId();
  const titleId = useId();
  const textId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<AddSourceMode>(initialMode);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  // "From storage" appears once a storage service is connected (Settings → Storage).
  const storage = useStorageSettings();
  const hasStorage = storage ? storageIds.some((id) => isStorageReady(storage, id)) : false;

  function describe(error: unknown): string {
    if (error instanceof IngestError) {
      if (error.reason === "read")
        return t("errors.read", { name: error.subject, error: error.detail });
      return t(`errors.${error.reason}`, { name: error.subject });
    }
    return error instanceof Error ? error.message : String(error);
  }

  /** Runs the adds, reports what happened and closes when everything worked. */
  async function run(tasks: (() => Promise<unknown>)[]) {
    setBusy(true);
    setErrors([]);
    const results = await Promise.allSettled(tasks.map((task) => task()));
    setBusy(false);
    const added = results.filter((result) => result.status === "fulfilled").length;
    const failed = results.flatMap((result) =>
      result.status === "rejected" ? [describe(result.reason)] : [],
    );
    if (added > 0) toast.success(t("added", { count: added }));
    if (failed.length > 0) setErrors(failed);
    else onDone();
  }

  function addFiles(files: FileList | File[]) {
    const list = [...files];
    if (list.length > 0) void run(list.map((file) => () => ingestFile(notebookId, file)));
  }

  function submit() {
    if (mode === "url") {
      const address = url.trim();
      if (!/^https?:\/\/\S+$/i.test(address)) {
        setErrors([t("errors.url")]);
        return;
      }
      void run([() => ingestUrl(notebookId, address)]);
    } else if (mode === "text" && text.trim()) {
      void run([
        () => ingestText(notebookId, title.trim() || t("addDialog.textTitlePlaceholder"), text),
      ]);
    }
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  };

  const video = mode === "url" ? youTubeId(url) : null;

  const canSubmit =
    !busy && (mode === "url" ? url.trim() !== "" : mode === "text" ? text.trim() !== "" : false);

  return (
    <>
      <Dialog.Body>
        <Segmented<AddSourceMode>
          aria-label={t("addDialog.title")}
          value={mode}
          onValueChange={(next) => {
            setMode(next);
            setErrors([]);
          }}
          className="w-full *:flex-1"
          options={[
            {
              value: "file",
              label: t("addDialog.tabs.file"),
              icon: <Icon icon={CloudUploadIcon} size={16} />,
            },
            ...(hasStorage
              ? [
                  {
                    value: "cloud" as const,
                    label: t("addDialog.tabs.cloud"),
                    icon: <Icon icon={CloudServerIcon} size={16} />,
                  },
                ]
              : []),
            {
              value: "url",
              label: t("addDialog.tabs.url"),
              icon: <Icon icon={Link01Icon} size={16} />,
            },
            {
              value: "text",
              label: t("addDialog.tabs.text"),
              icon: <Icon icon={TextIcon} size={16} />,
            },
          ]}
        />

        {mode === "cloud" && storage ? (
          <CloudBrowser
            mode="sources"
            accept={SOURCE_EXTENSIONS}
            busy={busy}
            onChoose={(service, files) => {
              const client = storageClient(service, storage[service]);
              return run(
                files.map(
                  (file) => async () => ingestFile(notebookId, await client.download(file)),
                ),
              );
            }}
          />
        ) : mode === "file" ? (
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              "flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed px-6 py-10 text-center transition-colors",
              dragging && "border-info bg-info/5",
            )}
          >
            {busy ? (
              <div role="status">
                <NibEmpty
                  pose="teach"
                  size="s"
                  title={t("addDialog.adding")}
                  className="p-0"
                  imageClassName="h-20"
                />
              </div>
            ) : (
              <>
                <span className="flex size-12 items-center justify-center rounded-full bg-muted">
                  <Icon icon={CloudUploadIcon} size={22} />
                </span>
                <p className="text-sm font-medium">{t("addDialog.drop")}</p>
              </>
            )}
            <Button
              type="button"
              variant="outline"
              shape="pill"
              size="sm"
              disabled={busy}
              onClick={() => fileInput.current?.click()}
            >
              {t("addDialog.choose")}
            </Button>
            <p className="text-xs text-muted-foreground">{t("addDialog.fileTypes")}</p>
            <input
              ref={fileInput}
              type="file"
              multiple
              accept={ACCEPTED_FILES}
              className="hidden"
              onChange={(event) => {
                if (event.target.files) addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
        ) : (
          <form
            id={formId}
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            {mode === "url" ? (
              <Field
                label={t("addDialog.urlLabel")}
                htmlFor={urlId}
                hint={video ? t("addDialog.youtubeHint") : t("addDialog.urlHint")}
              >
                <Input.Group>
                  <Input.Addon>
                    <Icon
                      icon={video ? YoutubeIcon : Globe02Icon}
                      size={16}
                      className={video ? "text-foreground" : undefined}
                    />
                  </Input.Addon>
                  <Input
                    id={urlId}
                    type="url"
                    inputMode="url"
                    autoFocus
                    placeholder={t("addDialog.urlPlaceholder")}
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                  />
                  {video ? (
                    <Input.Addon align="end">
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                        {t("formats.youtube")}
                      </span>
                    </Input.Addon>
                  ) : null}
                </Input.Group>
              </Field>
            ) : (
              <>
                <Field label={t("addDialog.textTitle")} htmlFor={titleId}>
                  <Input
                    id={titleId}
                    placeholder={t("addDialog.textTitlePlaceholder")}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                </Field>
                <Field label={t("addDialog.textLabel")} htmlFor={textId}>
                  <Textarea
                    id={textId}
                    minRows={6}
                    maxRows={14}
                    placeholder={t("addDialog.textPlaceholder")}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                  />
                </Field>
              </>
            )}
          </form>
        )}

        {errors.length > 0 ? (
          <ul role="alert" className="flex flex-col gap-1 text-sm text-destructive">
            {errors.map((error, at) => (
              <li key={at}>{error}</li>
            ))}
          </ul>
        ) : null}
      </Dialog.Body>
      <Dialog.Footer>
        <Dialog.Close render={<Button variant="secondary" />}>
          {tCommon("actions.cancel")}
        </Dialog.Close>
        {mode !== "file" ? (
          <Button type="submit" form={formId} disabled={!canSubmit} loading={busy}>
            {t("addDialog.submit")}
          </Button>
        ) : null}
      </Dialog.Footer>
    </>
  );
}
