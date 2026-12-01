import {
  CloudIcon,
  FlashIcon,
  Key01Icon,
  RefreshIcon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Segmented } from "@/components/common/segmented";
import { Nib } from "@/components/nib/nib";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Icon, type IconSvgElement } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { Select } from "@/components/panelui/select";
import { Sheet } from "@/components/panelui/sheet";
import { Switch } from "@/components/panelui/switch";
import {
  openPortal,
  refreshAccount,
  setOverage,
  signIn,
  startCheckout,
  useAccount,
} from "@/lib/account/account";
import { setCloudSyncEnabled, syncNow, useCloudSync } from "@/lib/account/cloud-sync";
import { formatRelativeTime } from "@/lib/format";
import type { AccountState } from "@/lib/account/account";
import { cn } from "@/lib/utils";

type Plan = "pro" | "max";

const caps = [500, 1000, 2000];
const included: Record<Plan, { credits: number; storage: number }> = {
  pro: { credits: 1250, storage: 20 },
  max: { credits: 3500, storage: 50 },
};

/**
 * Settings → Subscription: with a plan, what has been used this month, extra
 * usage and where to manage it; without one, the two plans side by side and
 * what the chosen one includes, bought through Dodo Payments. Without an
 * account, the button signs in first and then opens the checkout. Signing out
 * lives in Settings → Account.
 */
export function SubscriptionPanel() {
  const { t, i18n } = useTranslation("settings");
  const account = useAccount();
  const [busy, setBusy] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Plan>("pro");

  const run = async (what: string, action: () => Promise<unknown>) => {
    setBusy(what);
    try {
      await action();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message !== "cancelled")
        toast.error(message === "popup-blocked" ? t("subscription.popupBlocked") : message);
    } finally {
      setBusy(null);
    }
  };

  if (account === undefined) return null;
  const plan = account?.account.plan ?? null;
  const credits = account?.account.credits;
  const remaining = credits ? Math.max(0, Math.floor(credits.included - credits.used)) : 0;

  return (
    <>
      <Sheet.Header
        title={
          plan
            ? t("subscription.planName", { plan: t(`subscription.plans.${plan}`) })
            : t("subscription.title")
        }
        className="theme-light rounded-t-[28px] bg-pad text-on-pad"
      >
        <div className="-me-8 grid min-h-36 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-end gap-2 sm:min-h-44">
          {plan ? (
            <Sheet.Description className="pb-2 text-on-pad">
              <span className="block text-4xl leading-none font-semibold tracking-tight tabular-nums sm:text-5xl">
                {remaining.toLocaleString(i18n.language)}
              </span>
              <span className="mt-1 block">{t("subscription.remainingLabel")}</span>
            </Sheet.Description>
          ) : (
            <Sheet.Description className="max-w-44 pb-2 text-sm text-on-pad">
              {t("subscription.description")}
            </Sheet.Description>
          )}
          {/* The sheet's own close button takes the sheet's theme, which is lost on this ground. */}
          <Sheet.Close className="absolute end-4 top-4 z-10 bg-card/70 text-on-pad hover:bg-card hover:text-on-pad" />
          <Nib pose="bottle" className="h-36 w-full object-contain object-bottom sm:h-44" />
        </div>
      </Sheet.Header>
      <Sheet.Body>
        <div className="flex flex-col gap-5 pt-5 pb-4">
          {plan && account ? (
            <CurrentPlan account={account} plan={plan} busy={busy} run={run} />
          ) : (
            <>
              <Segmented<Plan>
                aria-label={t("subscription.choose")}
                value={chosen}
                onValueChange={setChosen}
                options={[
                  { value: "pro", label: t("subscription.plans.pro") },
                  { value: "max", label: t("subscription.plans.max") },
                ]}
                className="w-full *:flex-1"
              />

              <div className="flex flex-col gap-4">
                <div>
                  <p className="flex items-baseline gap-1">
                    <span className="text-4xl font-semibold tracking-tight tabular-nums">
                      {t(`subscription.amount.${chosen}`)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {t("subscription.perMonth")}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t(`subscription.tagline.${chosen}`)}
                  </p>
                </div>
                <ul className="divide-y border-y">
                  <Feature icon={SparklesIcon} text={t("subscription.features.haiku")} />
                  <Feature
                    icon={FlashIcon}
                    text={t("subscription.features.credits", {
                      count: included[chosen].credits,
                      formatted: included[chosen].credits.toLocaleString(i18n.language),
                    })}
                  />
                  <Feature
                    icon={CloudIcon}
                    text={t("subscription.features.storage", { size: included[chosen].storage })}
                  />
                  <Feature icon={RefreshIcon} text={t("subscription.features.sync")} />
                  <Feature icon={Key01Icon} text={t("subscription.features.keys")} />
                </ul>
                <Button
                  size="lg"
                  className="w-full"
                  disabled={busy !== null}
                  aria-busy={busy === chosen}
                  onClick={() =>
                    void run(chosen, async () => {
                      // Without an account, sign in first; the checkout follows.
                      if (!account) await signIn("signin");
                      await startCheckout(chosen);
                    })
                  }
                >
                  {t("subscription.choosePlan", { plan: t(`subscription.plans.${chosen}`) })}
                </Button>
              </div>

              {!account ? (
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    variant="outline"
                    disabled={busy !== null}
                    onClick={() => void run("signin", () => signIn("signin"))}
                  >
                    {t("subscription.signIn")}
                  </Button>
                  <Button
                    className="flex-1"
                    variant="outline"
                    disabled={busy !== null}
                    onClick={() => void run("signup", () => signIn("signup"))}
                  >
                    {t("subscription.createAccount")}
                  </Button>
                </div>
              ) : null}
            </>
          )}

          <p className="text-xs text-muted-foreground">{t("subscription.keysStay")}</p>
        </div>
      </Sheet.Body>
    </>
  );
}

/** The active plan: when it renews, what is used and left, extra usage, and managing it. */
function CurrentPlan({
  account,
  plan,
  busy,
  run,
}: {
  account: AccountState;
  plan: Plan;
  busy: string | null;
  run: (what: string, action: () => Promise<unknown>) => Promise<void>;
}) {
  const { t, i18n } = useTranslation("settings");
  const { credits, storage, periodEnd, cancelAtPeriodEnd, overage } = account.account;
  const date = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString(i18n.language, { day: "numeric", month: "long" }) : "";
  const gb = (bytes: number) => (bytes / 1024 ** 3).toFixed(bytes < 1024 ** 3 ? 2 : 1);

  return (
    <>
      <div className="flex flex-col gap-4">
        <Meter
          label={t("subscription.credits")}
          used={Math.max(0, credits.included - credits.used)}
          total={credits.included}
          detail={t("subscription.creditsOf", {
            total: credits.included.toLocaleString(i18n.language),
          })}
          remaining
        />
        {credits.included > 0 && credits.used >= credits.included && !overage.enabled ? (
          <NibEmpty
            pose="ink"
            size="s"
            layout="inline"
            title={
              periodEnd && !cancelAtPeriodEnd
                ? t("subscription.outOfInkUntil", { date: date(periodEnd) })
                : t("subscription.outOfInk")
            }
            text={t("subscription.features.keys")}
            className="rounded-2xl bg-muted/60"
            imageClassName="h-20 max-w-24"
          />
        ) : null}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {periodEnd ? (
            <span>
              {cancelAtPeriodEnd
                ? t("subscription.cancels", { date: date(periodEnd) })
                : t("subscription.renews", { date: date(periodEnd) })}
            </span>
          ) : null}
          <span className="ms-auto font-medium tabular-nums">
            {t(`subscription.amount.${plan}`)}
            {t("subscription.perMonth")}
          </span>
        </div>
        <div className="border-t pt-4">
          <Meter
            label={t("subscription.storage")}
            used={storage.used}
            total={storage.included}
            detail={t("subscription.storageUsed", {
              used: gb(storage.used),
              total: gb(storage.included),
            })}
          />
        </div>
      </div>

      <SyncRow />

      <section className="flex flex-col gap-2 border-y py-3">
        <label className="flex cursor-pointer items-center gap-3">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">{t("subscription.overage")}</span>
            <span className="block text-xs text-muted-foreground">
              {t("subscription.overageHint")}
            </span>
          </span>
          <Switch
            checked={overage.enabled}
            onCheckedChange={(enabled) =>
              void run("overage", () => setOverage(enabled, overage.capCents))
            }
          />
        </label>
        {overage.enabled ? (
          <Select
            items={caps.map((cents) => ({
              value: cents,
              label: t("subscription.cap", { amount: (cents / 100).toFixed(0) }),
            }))}
            value={overage.capCents}
            onValueChange={(next) =>
              typeof next === "number" && void run("overage", () => setOverage(true, next))
            }
          >
            <Select.Trigger aria-label={t("subscription.capLabel")} className="w-full">
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              {caps.map((cents) => (
                <Select.Item key={cents} value={cents}>
                  {t("subscription.cap", { amount: (cents / 100).toFixed(0) })}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        ) : null}
      </section>

      <div className="flex gap-2">
        <Button
          className="flex-1"
          variant="outline"
          disabled={busy !== null}
          onClick={() => void run("portal", openPortal)}
        >
          {t("subscription.manage")}
        </Button>
        <Button
          className="flex-1"
          variant="ghost"
          disabled={busy !== null}
          onClick={() => void run("refresh", refreshAccount)}
        >
          {t("subscription.refresh")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("subscription.manageHint")}</p>
    </>
  );
}

/** Skills and plugins in the cloud: on by default, with when they last synced. */
function SyncRow() {
  const { t, i18n } = useTranslation("settings");
  const sync = useCloudSync();
  if (!sync) return null;
  const status = sync.error
    ? t("subscription.syncError", { error: sync.error })
    : sync.syncedAt
      ? t("subscription.syncedAt", { when: formatRelativeTime(sync.syncedAt, i18n.language) })
      : t("subscription.syncNever");
  return (
    <label className="flex cursor-pointer items-center gap-3 border-t pt-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background ring-1 ring-foreground/[0.06]">
        <Icon icon={RefreshIcon} size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{t("subscription.sync")}</span>
        <span
          className={cn("block text-xs", sync.error ? "text-destructive" : "text-muted-foreground")}
        >
          {sync.enabled ? status : t("subscription.syncOff")}
        </span>
      </span>
      <Switch
        checked={sync.enabled}
        onCheckedChange={(enabled) =>
          void setCloudSyncEnabled(enabled).then(() => (enabled ? syncNow() : undefined))
        }
      />
    </label>
  );
}

function Feature({ icon, text }: { icon: IconSvgElement; text: string }) {
  return (
    <li className="flex items-center gap-3 py-2.5 text-sm">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
        <Icon icon={icon} size={15} />
      </span>
      {text}
    </li>
  );
}

function Meter({
  label,
  used,
  total,
  detail,
  remaining = false,
}: {
  label: string;
  used: number;
  total: number;
  detail: string;
  remaining?: boolean;
}) {
  const share = total > 0 ? Math.min(1, used / total) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {Math.round(share * 100)}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(share * 100)}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full",
            remaining ? "bg-bird dark:bg-bird-cyan" : share >= 0.9 ? "bg-warning" : "bg-primary",
          )}
          style={{ width: `${share * 100}%` }}
        />
      </div>
      <span className="text-xs text-muted-foreground">{detail}</span>
    </div>
  );
}
