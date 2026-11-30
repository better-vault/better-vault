import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/panelui/button";
import { Dialog } from "@/components/panelui/dialog";
import { desktopBridge, type UpdateInfo } from "@/lib/desktop/bridge";
import { useUpdates } from "@/lib/updates/use-updates";
import { compareVersions } from "@/lib/updates/version";
import { UpdateDialog } from "./update-dialog";
import { UpdateStatus } from "./update-status";

const lastVersionKey = "better-vault:last-version";
const updateKey = "better-vault:update";
const offeredKey = "better-vault:update-offered";

let launchUpdate: { from: string; info: UpdateInfo } | null | undefined;

/** The update this launch finished, or null. Read once per page load. */
function updatedOnLaunch() {
  if (launchUpdate !== undefined) return launchUpdate;
  const version = desktopBridge()?.version ?? "";
  const last = localStorage.getItem(lastVersionKey);
  if (version) localStorage.setItem(lastVersionKey, version);
  if (!version || !last || compareVersions(version, last) <= 0) return (launchUpdate = null);
  let info: UpdateInfo = { version };
  try {
    const saved = JSON.parse(localStorage.getItem(updateKey) ?? "null") as UpdateInfo | null;
    if (saved?.version === version) info = saved;
  } catch {
    // What was kept can't be read; the version alone will do.
  }
  return (launchUpdate = { from: last, info });
}

/**
 * The desktop app's update dialogs, mounted once around every page:
 * - the update alert, when a new version is out (once per version), while it
 *   downloads, when it is ready to install, and on its first launch;
 * - the updates dialog, opened by the menu's "Check for Updates…" when there
 *   is nothing to install.
 */
export function UpdatesHost() {
  const bridge = desktopBridge();
  if (!bridge) return null;
  return <DesktopUpdates version={bridge.version} />;
}

function DesktopUpdates({ version }: { version: string }) {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation();
  const updates = useUpdates();
  const { state } = updates;
  const [asked, setAsked] = useState(false);
  // The moment the person closed, so it stays closed until the next one.
  const [closed, setClosed] = useState<string | null>(() => localStorage.getItem(offeredKey));
  const [updated, setUpdated] = useState(updatedOnLaunch);

  // The menu's "Check for Updates…".
  useEffect(() => desktopBridge()?.updates.onOpen(() => setAsked(true)), []);

  const info =
    state.status === "available" || state.status === "downloading" || state.status === "ready"
      ? state
      : null;
  // Kept for the first launch of the new version, which has no updater state.
  useEffect(() => {
    if (state.status === "ready")
      localStorage.setItem(
        updateKey,
        JSON.stringify({ version: state.version, notes: state.notes }),
      );
  }, [state]);

  const moment = info ? `${info.status}:${info.version}` : null;
  const open = info !== null && (asked || closed !== moment);
  const close = () => {
    setAsked(false);
    setClosed(moment);
    if (moment && info?.status === "available") localStorage.setItem(offeredKey, moment);
  };

  return (
    <>
      <Dialog open={asked && !info} onOpenChange={setAsked}>
        <Dialog.Content size="sm" closeLabel={tCommon("actions.close")}>
          <Dialog.Header title={t("updates.title")} description={t("about.version", { version })} />
          <Dialog.Body>
            <UpdateStatus updates={updates} />
          </Dialog.Body>
        </Dialog.Content>
      </Dialog>

      {info ? (
        <UpdateDialog
          open={open && !updated}
          onClose={close}
          moment={info.status}
          from={version}
          info={info}
          percent={info.status === "downloading" ? info.percent : 0}
          title={
            info.status === "downloading"
              ? t("updates.dialog.downloading", { percent: info.percent })
              : t(`updates.dialog.${info.status}`)
          }
          note={
            info.status === "downloading"
              ? t("updates.dialog.downloadingBody")
              : info.status === "ready"
                ? t("updates.dialog.readyBody")
                : undefined
          }
          actions={
            <>
              <Button size="lg" variant="ghost" onClick={close}>
                {info.status === "downloading" ? t("updates.dialog.hide") : t("updates.later")}
              </Button>
              {info.status === "available" ? (
                <Button size="lg" onClick={updates.download}>
                  {t("updates.dialog.download")}
                </Button>
              ) : info.status === "ready" ? (
                <Button size="lg" onClick={updates.install}>
                  {t("updates.dialog.restart")}
                </Button>
              ) : null}
            </>
          }
        />
      ) : null}

      {updated ? (
        <UpdateDialog
          open
          onClose={() => setUpdated(null)}
          moment="updated"
          from={updated.from}
          info={updated.info}
          title={t("updates.dialog.updated", { version: updated.info.version })}
          actions={
            <Button size="lg" onClick={() => setUpdated(null)}>
              {t("updates.gotIt")}
            </Button>
          }
        />
      ) : null}
    </>
  );
}
