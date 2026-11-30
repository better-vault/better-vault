import { GoogleIcon, Mail01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { Input } from "@/components/panelui/input";
import { Select } from "@/components/panelui/select";
import {
  setUsername,
  signIn,
  startCheckout,
  useAccount,
  usernameAvailable,
} from "@/lib/account/account";
import { chatProviderIds, providers, type ProviderId } from "@/lib/ai/catalog";
import { connectLocal, connectWithKey, providerOfKey } from "@/lib/ai/connect";
import { cn } from "@/lib/utils";

export type ModelChoice = "account" | "key" | "local";
const choices: readonly ModelChoice[] = ["account", "key", "local"];

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Which of the three lights answers: Better Vault AI, the person's own key, or this computer. */
export function ModelStep({
  choice,
  onChoice,
}: {
  choice: ModelChoice;
  onChoice: (choice: ModelChoice) => void;
}) {
  const { t } = useTranslation("common");
  return (
    <>
      <h1 className="onboarding-title px-6 pt-[6vh] text-[2.75rem] sm:text-center sm:text-6xl lg:text-7xl">
        {t("onboarding.model.title")}
      </h1>
      <div
        role="radiogroup"
        aria-label={t("onboarding.model.title")}
        className="mx-auto mt-6 grid w-[94%] max-w-[78rem] items-start gap-2.5 sm:mt-[4vh] lg:grid-cols-3 lg:gap-6"
      >
        {choices.map((each) => (
          <Choice
            key={each}
            chosen={choice === each}
            title={t(`onboarding.model.${each}.title`)}
            body={t(`onboarding.model.${each}.body`)}
            onChoose={() => onChoice(each)}
          >
            {each === "account" ? <AccountForm /> : each === "key" ? <KeyForm /> : <LocalForm />}
          </Choice>
        ))}
      </div>
    </>
  );
}

function Choice({
  chosen,
  title,
  body,
  onChoose,
  children,
}: {
  chosen: boolean;
  title: string;
  body: string;
  onChoose: () => void;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-[1.625rem] transition-colors",
        chosen
          ? "theme-light bg-card text-on-pad"
          : "bg-night/80 ring-2 ring-night-line/35 ring-inset hover:ring-night-line/70",
      )}
    >
      <button
        type="button"
        role="radio"
        aria-checked={chosen}
        onClick={onChoose}
        className="block w-full cursor-pointer rounded-[1.625rem] px-5 py-4 text-start outline-none focus-visible:ring-4 focus-visible:ring-bird-cyan sm:px-6 sm:py-5"
      >
        <span className="block text-xl font-semibold tracking-tight sm:text-2xl">{title}</span>
        <span className={cn("mt-1 text-base sm:text-lg", chosen ? "block" : "hidden lg:block")}>
          {body}
        </span>
      </button>
      {chosen ? <div className="px-5 pb-5 sm:px-6 sm:pb-6">{children}</div> : null}
    </section>
  );
}

function Done({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 font-medium" role="status">
      <Icon icon={Tick02Icon} size={20} className="text-success" />
      {children}
    </p>
  );
}

function AccountForm() {
  const { t } = useTranslation("common");
  const account = useAccount();
  const [busy, setBusy] = useState(false);

  const start = async (mode: "signin" | "signup") => {
    setBusy(true);
    try {
      await signIn(mode);
    } catch (error) {
      const text = message(error);
      if (text !== "cancelled")
        toast.error(text === "popup-blocked" ? t("onboarding.popupBlocked") : text);
    } finally {
      setBusy(false);
    }
  };

  const subscribe = async (plan: "pro" | "max") => {
    setBusy(true);
    try {
      await startCheckout(plan);
    } catch (error) {
      toast.error(message(error));
    } finally {
      setBusy(false);
    }
  };

  if (!account)
    return (
      <div className="flex flex-wrap gap-2">
        <Button
          size="lg"
          loading={busy}
          className="bg-bird text-white"
          onClick={() => void start("signin")}
        >
          <Icon icon={GoogleIcon} size={18} />
          {t("onboarding.model.account.google")}
        </Button>
        <Button
          size="lg"
          variant="secondary"
          disabled={busy}
          className="bg-pad text-on-pad"
          onClick={() => void start("signup")}
        >
          <Icon icon={Mail01Icon} size={18} />
          {t("onboarding.model.account.email")}
        </Button>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <Done>{t("onboarding.model.account.signedIn", { email: account.user.email })}</Done>
      {account.user.username ? null : <UsernameForm />}
      {account.account.plan ? null : (
        <div className="flex flex-wrap gap-2">
          {(["pro", "max"] as const).map((plan) => (
            <Button
              key={plan}
              size="lg"
              disabled={busy}
              variant={plan === "pro" ? "default" : "secondary"}
              className={plan === "pro" ? "bg-bird text-white" : "bg-pad text-on-pad"}
              onClick={() => void subscribe(plan)}
            >
              {t(`onboarding.model.account.${plan}`)}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

function UsernameForm() {
  const { t } = useTranslation("common");
  const id = useId();
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "free" | "taken" | "invalid">("idle");
  const valid = /^[a-zA-Z0-9_.]{3,30}$/.test(value);

  useEffect(() => {
    if (!value) return;
    let live = true;
    const timer = setTimeout(
      () => {
        if (!valid) return setState("invalid");
        setState("checking");
        void usernameAvailable(value).then((free) => live && setState(free ? "free" : "taken"));
      },
      valid ? 350 : 0,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [value, valid]);

  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (state === "free")
          void setUsername(value).catch((error: unknown) => toast.error(message(error)));
      }}
    >
      <label htmlFor={id} className="text-sm font-medium">
        {t("onboarding.username.label")}
      </label>
      <div className="flex gap-2">
        <Input
          id={id}
          autoComplete="username"
          spellCheck={false}
          value={value}
          onChange={(event) => setValue(event.target.value.trim())}
          aria-invalid={state === "invalid" || state === "taken" ? true : undefined}
        />
        <Button type="submit" variant="secondary" disabled={state !== "free"}>
          {t("onboarding.username.save")}
        </Button>
      </div>
      <p className="text-sm" role="status">
        {!value || state === "idle"
          ? t("onboarding.username.hint")
          : t(`onboarding.username.${state}`)}
      </p>
    </form>
  );
}

/** The providers that take a key: everything in the model picker but Better Vault AI and local ones. */
const keyed = chatProviderIds.filter((id) => id !== "bettervault" && providers[id].needsKey);

function KeyForm() {
  const { t } = useTranslation("common");
  const [key, setKey] = useState("");
  const [picked, setPicked] = useState<ProviderId>("openai");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState<string | null>(null);
  const provider = providerOfKey(key) ?? picked;

  if (connected) return <Done>{t("onboarding.model.key.connected", { name: connected })}</Done>;
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        void connectWithKey(provider, key)
          .then(() => setConnected(providers[provider].name))
          .catch((failure: unknown) => setError(message(failure)))
          .finally(() => setBusy(false));
      }}
    >
      <div className="flex gap-2">
        <Select value={provider} onValueChange={(value) => setPicked(value as ProviderId)}>
          <Select.Trigger aria-label={t("onboarding.model.key.provider")} className="w-36 shrink-0">
            <Select.Value>{(value: ProviderId) => providers[value].name}</Select.Value>
          </Select.Trigger>
          <Select.Content>
            {keyed.map((id) => (
              <Select.Item key={id} value={id}>
                {providers[id].name}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>
        <Input
          type="password"
          autoComplete="off"
          value={key}
          placeholder={t("onboarding.model.key.placeholder")}
          aria-label={t("onboarding.model.key.placeholder")}
          aria-invalid={error ? true : undefined}
          onChange={(event) => setKey(event.target.value)}
        />
        <Button type="submit" loading={busy} disabled={!key.trim()} className="bg-bird text-white">
          {t("onboarding.model.key.save")}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  );
}

function LocalForm() {
  const { t } = useTranslation("common");
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<{ name: string; models: number }[] | null>(null);
  return (
    <div className="flex flex-col gap-3">
      {found && found.length > 0 ? (
        found.map((each) => (
          <Done key={each.name}>
            {t("onboarding.model.local.found", { name: each.name, count: each.models })}
          </Done>
        ))
      ) : (
        <Button
          size="lg"
          loading={busy}
          className="self-start bg-bird text-white"
          onClick={() => {
            setBusy(true);
            void connectLocal()
              .then(setFound)
              .finally(() => setBusy(false));
          }}
        >
          {t("onboarding.model.local.look")}
        </Button>
      )}
      {found && found.length === 0 ? (
        <p className="text-sm" role="status">
          {t("onboarding.model.local.none")}
        </p>
      ) : null}
    </div>
  );
}
