import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { checkAutomations } from "@/lib/automations/engine";
import { listAutomations } from "@/lib/db/automations";
import { routes } from "@/lib/routes";
import { useAutomationWords } from "./describe";

/** How often the page looks for automations that are due. */
const EVERY = 60_000;

/**
 * Runs automations while the app is open: every minute, when the window
 * comes back, and at start. One tab at a time does it (a Web Lock), so two
 * open tabs never make the same output twice.
 */
export function AutomationRunner() {
  const { t } = useTranslation("automations");
  const { t: tStudio } = useTranslation("studio");
  const words = useAutomationWords();
  const navigate = useNavigate();
  const latest = useRef({ t, tStudio, words, navigate });
  useEffect(() => {
    latest.current = { t, tStudio, words, navigate };
  });

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      const { t, tStudio, words, navigate } = latest.current;
      const before = new Map((await listAutomations()).map((each) => [each.id, each.runs[0]?.id]));
      await checkAutomations(tStudio, words.reasons, t("interrupted"));
      if (stopped) return;
      // A new run that waits for the person's OK is worth a toast.
      for (const automation of await listAutomations()) {
        const run = automation.runs[0];
        if (run && run.id !== before.get(automation.id) && run.status === "waiting")
          toast(t("toast.waiting", { name: automation.name }), {
            action: {
              label: t("toast.view"),
              onClick: () => void navigate(`${routes.home}?view=automations`),
            },
          });
      }
    };
    const tick = () => {
      if (stopped || document.visibilityState === "hidden") return;
      const run = () => check().catch(() => undefined);
      if (navigator.locks)
        void navigator.locks.request("better-vault:automations", { ifAvailable: true }, (lock) =>
          lock ? run() : undefined,
        );
      else void run();
    };
    tick();
    const timer = setInterval(tick, EVERY);
    document.addEventListener("visibilitychange", tick);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  return null;
}
