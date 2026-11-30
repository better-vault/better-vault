import { ArrowRight02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import { Dialog } from "@/components/panelui/dialog";
import { PixelScene } from "@/components/pixel/pixel-scene";
import type { UpdateInfo } from "@/lib/desktop/bridge";
import { megabytes } from "@/lib/updates/notes";
import { releaseNotesUrl } from "@/lib/updates/version";

export type UpdateMoment = "available" | "downloading" | "ready" | "updated";

interface UpdateDialogProps {
  open: boolean;
  onClose: () => void;
  moment: UpdateMoment;
  /** The version running now, or before the update. */
  from: string | null;
  info: UpdateInfo;
  /** How much has downloaded, 0 to 100. */
  percent?: number;
  title: string;
  note?: string;
  actions: ReactNode;
}

/**
 * The update alert, one dialog for four moments: the new version hangs under
 * its parachute, comes down as it downloads, waits by the vault, and opens.
 */
export function UpdateDialog({
  open,
  onClose,
  moment,
  from,
  info,
  percent = 0,
  title,
  note,
  actions,
}: UpdateDialogProps) {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation();
  const falling = moment === "available" || moment === "downloading";
  const lists = (moment === "available" || moment === "updated") && info.notes?.length;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Content
        variant="plain"
        size="lg"
        closeLabel={tCommon("actions.close")}
        className="max-w-[32.5rem]"
      >
        <div className="relative aspect-[28/15] shrink-0 overflow-hidden bg-night">
          <PixelScene
            name={
              moment === "ready"
                ? "update-ready"
                : moment === "updated"
                  ? "update-open"
                  : "update-sky"
            }
            className="absolute inset-0 size-full"
          />
          {falling ? (
            <div
              className="absolute start-[28%] w-[28.6%] transition-[top] duration-500 ease-linear motion-reduce:transition-none"
              style={{ top: moment === "available" ? "4%" : `${-18 + percent * 0.44}%` }}
            >
              <PixelScene name="update-parcel" className="w-full" />
            </div>
          ) : null}
        </div>
        <div className="flex min-h-0 flex-col px-7 pt-6 pb-7">
          <Dialog.Title className="text-[1.75rem] leading-tight font-semibold tracking-tight">
            {title}
          </Dialog.Title>
          <p className="mt-2.5 flex items-center gap-2.5 font-mono text-base text-muted-foreground">
            {from ? (
              <span className="sr-only">
                {t("updates.dialog.from", { from, to: info.version })}
              </span>
            ) : null}
            <span aria-hidden className="contents">
              {from ? (
                <>
                  {from}
                  <Icon icon={ArrowRight02Icon} size={17} className="rtl:rotate-180" />
                </>
              ) : null}
              <span className="font-medium text-foreground">{info.version}</span>
            </span>
            {info.size && moment !== "updated" ? (
              <span className="ms-auto">{megabytes(info.size)}</span>
            ) : null}
          </p>
          {moment === "downloading" ? (
            <div
              role="progressbar"
              aria-label={t("updates.progress")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-4 h-5 rounded-lg bg-muted p-1"
            >
              <div className="update-cells h-full" style={{ width: `${percent}%` }} />
            </div>
          ) : null}
          {lists ? (
            <ul className="mt-4 flex flex-col gap-3 overflow-y-auto">
              {info.notes?.map((each) => (
                <li key={each} className="flex gap-3 text-[1.0625rem] leading-snug">
                  <Icon
                    icon={Tick02Icon}
                    size={20}
                    className="mt-px shrink-0 text-bird dark:text-bird-cyan"
                  />
                  {each}
                </li>
              ))}
            </ul>
          ) : null}
          {note ? <p className="mt-4 text-muted-foreground">{note}</p> : null}
          <div className="mt-6 flex items-center justify-end gap-2">
            <a
              href={releaseNotesUrl(info.version)}
              target="_blank"
              rel="noreferrer"
              className="me-auto font-medium underline-offset-4 hover:underline"
            >
              {t("updates.whatsNew")}
            </a>
            {actions}
          </div>
        </div>
      </Dialog.Content>
    </Dialog>
  );
}
