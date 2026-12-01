import {
  AudioWave01Icon,
  Cancel01Icon,
  Globe02Icon,
  Loading03Icon,
  Search01Icon,
  ViewIcon,
  ViewOffIcon,
} from "@hugeicons/core-free-icons";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Field } from "@/components/common/field";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Icon } from "@/components/icon";
import { ProviderIcon } from "@/components/provider-icon";
import { Button, buttonVariants } from "@/components/panelui/button";
import { Input } from "@/components/panelui/input";
import { Label } from "@/components/panelui/label";
import { Sheet } from "@/components/panelui/sheet";
import { Switch } from "@/components/panelui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Segmented } from "@/components/common/segmented";
import { Select } from "@/components/panelui/select";
import {
  chatProviderIds,
  providers,
  speechProviderIds,
  type Effort,
  type ProviderId,
} from "@/lib/ai/catalog";
import { desktopBridge } from "@/lib/desktop/bridge";
import { accountLabel, chatGPTStatus, chatGPTUsageUrl, signOutChatGPT } from "@/lib/chatgpt/client";
import {
  isProviderReady,
  updateProvider,
  useSettings,
  type AppSettings,
  type ProviderSettings,
} from "@/lib/db/settings";
import { cn } from "@/lib/utils";
import { SettingsRow } from "./settings-row";

type Status = "ready" | "needsKey" | "off";

/** OpenCode's plans and the addresses that choose them (lib/ai/opencode.ts). */
const openCodeAddress = {
  zen: "https://opencode.ai/inference",
  go: "https://opencode.ai/inference/go",
} as const;

function statusOf(settings: AppSettings, id: ProviderId): Status {
  if (isProviderReady(settings, id)) return "ready";
  return settings.providers[id].enabled && providers[id].needsKey ? "needsKey" : "off";
}

interface ProvidersPanelProps {
  /** Continue with ChatGPT: the settings sheet closes and opens its dialog. */
  onChatGPTSignIn: () => void;
}

/** The list of providers; each opens its own sheet. */
export function ProvidersPanel({ onChatGPTSignIn }: ProvidersPanelProps) {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation();
  const settings = useSettings();
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  // "claude" finds Anthropic: a provider is known by its models too.
  const matches = (id: ProviderId) =>
    [providers[id].name, ...providers[id].suggestedModels].join(" ").toLowerCase().includes(words);
  const ready = (id: ProviderId) => !!settings && statusOf(settings, id) !== "off";
  const chat = chatProviderIds.filter((id) => id !== "bettervault" && matches(id));
  // The ones in use come first; the rest are easier to find by kind.
  const groups = [
    { id: "inUse", ids: chat.filter(ready) },
    { id: "cloud", ids: chat.filter((id) => !ready(id) && !providers[id].local) },
    { id: "local", ids: chat.filter((id) => !ready(id) && providers[id].local) },
    { id: "speech", ids: speechProviderIds.filter(matches) },
  ] as const;

  return (
    <>
      <Sheet.Header title={t("providers.title")} description={t("providers.description")} />
      <Sheet.Body>
        {/* Better Vault AI is set up by subscribing (Settings → Subscription), not with a key. */}
        <Input.Group size="sm" className="mb-3">
          <Input.Addon>
            <Icon icon={Search01Icon} size={14} />
          </Input.Addon>
          <Input
            size="sm"
            type="search"
            aria-label={t("providers.search")}
            placeholder={t("providers.search")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </Input.Group>
        {groups.map(({ id, ids }) =>
          ids.length > 0 ? (
            <section key={id} className="mb-5 last:mb-0">
              <h3 className="mb-1 px-0.5 text-xs font-medium text-muted-foreground">
                {t(`providers.${id}`)}
              </h3>
              <ProviderList ids={ids} settings={settings} />
            </section>
          ) : null,
        )}
        {groups.every(({ ids }) => ids.length === 0) ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t("providers.noMatch", { query })}
          </p>
        ) : null}
      </Sheet.Body>
      <Sheet.Next name="provider" closeLabel={tCommon("actions.close")}>
        {(id: ProviderId) => <ProviderDetail id={id} onChatGPTSignIn={onChatGPTSignIn} />}
      </Sheet.Next>
    </>
  );
}

function ProviderList({
  ids,
  settings,
}: {
  ids: readonly ProviderId[];
  settings: AppSettings | undefined;
}) {
  const { t } = useTranslation("settings");
  return (
    <div className="-mx-2 flex flex-col gap-0.5">
      {ids.map((id) => {
        const status = settings ? statusOf(settings, id) : "off";
        return (
          <SettingsRow
            key={id}
            to="provider"
            payload={id}
            icon={<ProviderIcon provider={id} />}
            label={providers[id].name}
            hint={t(`providers.${status}`)}
            end={
              <span
                aria-hidden
                className={cn(
                  "size-2 rounded-full",
                  status === "ready"
                    ? "bg-success"
                    : status === "needsKey"
                      ? "bg-warning"
                      : "bg-muted-foreground/30",
                )}
              />
            }
          />
        );
      })}
    </div>
  );
}

function ProviderDetail({ id, onChatGPTSignIn }: { id: ProviderId; onChatGPTSignIn: () => void }) {
  const settings = useSettings();
  if (!settings) return null;
  return <ProviderForm id={id} saved={settings.providers[id]} onChatGPTSignIn={onChatGPTSignIn} />;
}

function ProviderForm({
  id,
  saved,
  onChatGPTSignIn,
}: {
  id: ProviderId;
  saved: ProviderSettings;
  onChatGPTSignIn: () => void;
}) {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation();
  const info = providers[id];
  const keyId = useId();
  const keyHintId = useId();
  const urlId = useId();
  const contextId = useId();
  const modelId = useId();
  // Fields keep their own state while typing; every change is saved at once.
  const [apiKey, setApiKey] = useState(saved.apiKey);
  const [baseURL, setBaseURL] = useState(saved.baseURL);
  const [context, setContext] = useState(String(saved.contextChars ?? info.contextChars));
  const [showKey, setShowKey] = useState(false);
  const [newModel, setNewModel] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<{
    text: string;
    kind: "offline" | "key" | "other";
  } | null>(null);

  const save = (patch: Partial<ProviderSettings>) => void updateProvider(id, patch);
  const openCodePlan = baseURL === openCodeAddress.go ? "go" : "zen";

  async function loadModels() {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch("/api/models", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          provider: id,
          credentials: saved.chatgpt
            ? { chatgpt: true }
            : id === "opencode"
              ? { apiKey: apiKey.trim(), baseURL: baseURL || info.defaultBaseURL }
              : info.needsKey
                ? { apiKey: apiKey.trim() }
                : { baseURL: baseURL.trim() },
        }),
      });
      const body = (await response.json()) as {
        models?: string[];
        contextTokens?: Record<string, number>;
        error?: string;
      };
      if (!response.ok || !body.models) throw new Error(body.error ?? response.statusText);
      await updateProvider(id, { models: body.models, contextTokens: body.contextTokens ?? {} });
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      const kind = !navigator.onLine
        ? "offline"
        : info.needsKey && !saved.chatgpt && /^40[13](?=[:\s])/.test(text)
          ? "key"
          : "other";
      setLoadError({ text, kind });
    } finally {
      setLoading(false);
    }
  }

  function addModel() {
    const value = newModel.trim();
    if (!value) return;
    const current = saved.models.length > 0 ? saved.models : [...info.suggestedModels];
    if (!current.includes(value)) save({ models: [value, ...current] });
    setNewModel("");
  }

  const models = saved.models.length > 0 ? saved.models : info.suggestedModels;
  const canLoad =
    saved.chatgpt !== null || (info.needsKey ? apiKey.trim() !== "" : baseURL.trim() !== "");

  return (
    <>
      <Sheet.Header
        title={info.name}
        description={info.local ? t("providers.localHint") : undefined}
      />
      <Sheet.Body>
        <div className="flex flex-col gap-5 pb-4">
          {/* OpenCode is on while it has a key; its sheet checks for OpenCode instead. */}
          {id === "opencode" ? (
            <OpenCodeCheck />
          ) : (
            <Label className="justify-between gap-4 rounded-2xl bg-muted/60 px-4 py-3">
              <Label.Text>{t("providers.enable", { name: info.name })}</Label.Text>
              <Switch checked={saved.enabled} onCheckedChange={(enabled) => save({ enabled })} />
            </Label>
          )}

          {id === "openai" ? (
            <ChatGPTCard account={saved.chatgpt} onSignIn={onChatGPTSignIn} />
          ) : null}

          {id === "opencode" ? (
            <Field
              label={t("providers.opencodePlan")}
              hint={t(`providers.opencodePlanHint.${openCodePlan}`)}
            >
              <Segmented<"zen" | "go">
                aria-label={t("providers.opencodePlan")}
                value={openCodePlan}
                onValueChange={(plan) => {
                  const next = openCodeAddress[plan];
                  setBaseURL(next);
                  save({ baseURL: next, models: [] });
                }}
                options={[
                  { value: "zen", label: "Zen" },
                  { value: "go", label: "Go" },
                ]}
              />
            </Field>
          ) : null}

          {info.kind === "audio" ? (
            <p className="flex items-start gap-2 rounded-2xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
              <Icon icon={AudioWave01Icon} size={16} className="mt-0.5 shrink-0 text-info" />
              {t("providers.audioOnly", { name: info.name })}
            </p>
          ) : null}

          {info.needsKey ? (
            <Field
              label={t("providers.apiKey")}
              htmlFor={keyId}
              action={
                info.keyUrl ? (
                  <a href={info.keyUrl} target="_blank" rel="noreferrer">
                    {t("providers.getKey")}
                  </a>
                ) : null
              }
            >
              <Input.Group>
                <Input
                  id={keyId}
                  aria-label={t("providers.apiKey")}
                  aria-describedby={!apiKey.trim() ? keyHintId : undefined}
                  type={showKey ? "text" : "password"}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={t("providers.apiKeyPlaceholder")}
                  value={apiKey}
                  onChange={(event) => {
                    const value = event.target.value;
                    setApiKey(value);
                    // A key being entered means the provider should be used.
                    save({
                      apiKey: value.trim(),
                      ...(value.trim() && !saved.enabled ? { enabled: true } : {}),
                      // With no switch, OpenCode is off once its key is removed.
                      ...(id === "opencode" && !value.trim() ? { enabled: false } : {}),
                    });
                  }}
                />
                <Input.Addon align="end">
                  <button
                    type="button"
                    onClick={() => setShowKey((shown) => !shown)}
                    aria-label={showKey ? t("providers.hideKey") : t("providers.showKey")}
                    className="cursor-pointer rounded p-0.5 hover:text-foreground"
                  >
                    <Icon icon={showKey ? ViewOffIcon : ViewIcon} size={16} />
                  </button>
                </Input.Addon>
              </Input.Group>
              {!apiKey.trim() ? (
                <div id={keyHintId}>
                  <NibEmpty
                    pose="key"
                    size="s"
                    layout="inline"
                    heading="h3"
                    title={t("providers.keyHint")}
                    className="w-fit px-0 py-0.5 [&_h3]:text-xs [&_h3]:font-normal [&_h3]:text-muted-foreground"
                    imageClassName="h-10 max-w-14"
                  />
                </div>
              ) : null}
            </Field>
          ) : (
            <Field label={t("providers.baseURL")} htmlFor={urlId}>
              <Input
                id={urlId}
                type="url"
                spellCheck={false}
                placeholder={info.defaultBaseURL}
                value={baseURL}
                onChange={(event) => {
                  setBaseURL(event.target.value);
                  save({ baseURL: event.target.value.trim() });
                }}
              />
            </Field>
          )}

          {info.kind === "audio" ? null : (
            <>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Icon
                  icon={Globe02Icon}
                  size={16}
                  className={info.webSearch ? "text-info" : undefined}
                />
                {info.webSearch ? t("providers.webSearch") : t("providers.noWebSearch")}
              </p>

              <Field
                label={t("providers.models")}
                action={
                  <button
                    type="button"
                    aria-label={loading ? t("providers.refreshing") : t("providers.refresh")}
                    disabled={!canLoad || loading}
                    onClick={loadModels}
                    className="inline-flex cursor-pointer items-center gap-1 text-foreground underline-offset-4 hover:underline disabled:cursor-default disabled:no-underline disabled:opacity-50"
                  >
                    {loading ? (
                      <Icon icon={Loading03Icon} size={14} className="animate-spin" />
                    ) : null}
                    {loading ? t("providers.refreshing") : t("providers.refresh")}
                  </button>
                }
                hint={
                  loadError
                    ? undefined
                    : saved.models.length > 0
                      ? t("providers.modelsLoaded", { count: saved.models.length })
                      : info.local
                        ? t("providers.modelsEmptyLocal", { name: info.name })
                        : t("providers.modelsSuggested", { name: info.name })
                }
              >
                {loadError ? (
                  <div role="alert">
                    {loadError.kind === "other" ? (
                      <p className="text-xs text-destructive">
                        {t("providers.loadFailed", { error: loadError.text })}
                      </p>
                    ) : (
                      <NibEmpty
                        pose={loadError.kind === "offline" ? "sleep" : "puzzled"}
                        size="s"
                        title={
                          loadError.kind === "offline"
                            ? tCommon("status.offline")
                            : t("providers.keyRefused")
                        }
                        text={t("providers.loadFailed", { error: loadError.text })}
                        className="rounded-2xl bg-muted/50"
                      >
                        {loadError.kind === "key" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => document.getElementById(keyId)?.focus()}
                          >
                            {t("providers.checkKey")}
                          </Button>
                        ) : null}
                      </NibEmpty>
                    )}
                  </div>
                ) : null}
                {models.length > 0 ? (
                  <ScrollArea className="rounded-xl border" viewportClassName="max-h-48">
                    <ul className="flex flex-wrap gap-1.5 p-2">
                      {models.map((model) => (
                        <li
                          key={model}
                          className="flex items-center gap-1 rounded-full bg-muted py-0.5 ps-2.5 pe-1 font-mono text-xs"
                        >
                          {model}
                          {saved.models.length > 0 ? (
                            <button
                              type="button"
                              aria-label={t("providers.removeModel", { model })}
                              onClick={() =>
                                save({ models: saved.models.filter((m) => m !== model) })
                              }
                              className="cursor-pointer rounded-full p-0.5 text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
                            >
                              <Icon icon={Cancel01Icon} size={12} />
                            </button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                ) : null}
                <form
                  className="flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    addModel();
                  }}
                >
                  <Input
                    id={modelId}
                    size="sm"
                    aria-label={t("providers.addModel")}
                    placeholder={t("providers.addModelPlaceholder")}
                    value={newModel}
                    spellCheck={false}
                    onChange={(event) => setNewModel(event.target.value)}
                    className="font-mono"
                  />
                  <Button type="submit" size="sm" variant="secondary" disabled={!newModel.trim()}>
                    {t("providers.addModel")}
                  </Button>
                </form>
              </Field>
            </>
          )}

          {info.efforts.length > 0 ? (
            <Field label={tCommon("effort.label")} hint={tCommon("effort.hint")}>
              <Select
                items={info.efforts.map((value) => ({
                  value,
                  label: tCommon(`effort.levels.${value}`),
                }))}
                value={info.efforts.includes(saved.effort) ? saved.effort : "provider-default"}
                onValueChange={(next) =>
                  typeof next === "string" && save({ effort: next as Effort })
                }
              >
                <Select.Trigger aria-label={tCommon("effort.label")} className="w-full">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  {info.efforts.map((value) => (
                    <Select.Item key={value} value={value}>
                      {tCommon(`effort.levels.${value}`)}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </Field>
          ) : null}

          {info.local ? (
            <Field
              label={t("providers.context")}
              htmlFor={contextId}
              hint={t("providers.contextHint")}
            >
              <Input
                id={contextId}
                type="number"
                inputMode="numeric"
                min={2000}
                step={1000}
                value={context}
                onChange={(event) => {
                  setContext(event.target.value);
                  const value = Number.parseInt(event.target.value, 10);
                  if (Number.isFinite(value) && value >= 2000) save({ contextChars: value });
                }}
              />
            </Field>
          ) : null}
        </div>
      </Sheet.Body>
    </>
  );
}

/**
 * Use your ChatGPT plan instead of a key (OpenAI only). Who is signed in is
 * checked with the local server, which holds the tokens.
 */
function ChatGPTCard({
  account,
  onSignIn,
}: {
  account: ProviderSettings["chatgpt"];
  onSignIn: () => void;
}) {
  const { t } = useTranslation("settings");
  const [signingOut, setSigningOut] = useState(false);
  const [unavailable, setUnavailable] = useState<"desktopOnly" | "off" | null>(null);

  // Keep the saved label in step with the server (signed out elsewhere, a backup from another computer).
  useEffect(() => {
    let cancelled = false;
    chatGPTStatus()
      .then(({ account: server, available, reason }) => {
        if (cancelled) return;
        setUnavailable(available ? null : (reason ?? "off"));
        if (!server && account) void updateProvider("openai", { chatgpt: null });
        if (server && (!account || server.email !== account.email))
          void updateProvider("openai", { chatgpt: { email: server.email, name: server.name } });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // Checked once each time the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signOut() {
    setSigningOut(true);
    try {
      const revoked = await signOutChatGPT();
      await updateProvider("openai", { chatgpt: null });
      toast(revoked ? t("chatgpt.signedOut") : t("chatgpt.signedOutUnconfirmed"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setSigningOut(false);
    }
  }

  if (unavailable === "off") return null;
  if (unavailable === "desktopOnly")
    return (
      <section className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-4">
        <h3 className="text-sm font-medium">{t("chatgpt.title")}</h3>
        <p className="text-sm text-muted-foreground">{t("chatgpt.desktopOnly")}</p>
        <a
          href="https://better-vault.dev/download"
          target="_blank"
          rel="noreferrer"
          className="self-start text-sm font-medium underline underline-offset-4"
        >
          {t("chatgpt.getDesktop")}
        </a>
      </section>
    );
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">{t("chatgpt.title")}</h3>
        <p className="text-sm text-muted-foreground">
          {account ? t("chatgpt.inUse") : t("chatgpt.description")}
        </p>
      </div>
      {account ? (
        <>
          <p className="truncate text-sm">
            {t("chatgpt.signedInAs", { account: accountLabel(account) })}
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={chatGPTUsageUrl}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {t("chatgpt.manageUsage")}
            </a>
            <Button variant="ghost" size="sm" disabled={signingOut} onClick={signOut}>
              {signingOut ? <Icon icon={Loading03Icon} size={14} className="animate-spin" /> : null}
              {t("chatgpt.signOut")}
            </Button>
          </div>
        </>
      ) : (
        <Button onClick={onSignIn} className="self-start">
          <ProviderIcon provider="openai" size={16} />
          {t("chatgpt.continue")}
        </Button>
      )}
    </section>
  );
}

/**
 * Desktop app: one row that says whether OpenCode is installed on this
 * computer, in the style of the other providers' switch row. "Check" looks
 * for it; when it's missing, the row offers the download. A Zen or Go key
 * works either way.
 */
function OpenCodeCheck() {
  const { t } = useTranslation("settings");
  const [state, setState] = useState<
    | { status: "idle" | "checking" }
    | { status: "found"; version: string; path: string }
    | { status: "missing" }
    | { status: "failed"; error: string }
  >({ status: "idle" });
  if (!desktopBridge()) return null;

  async function check() {
    setState({ status: "checking" });
    try {
      const response = await fetch("/api/opencode/detect", { method: "POST" });
      const body = (await response.json()) as {
        install?: { version: string; path: string } | null;
        error?: string;
      };
      if (!response.ok) throw new Error(body.error ?? response.statusText);
      setState(
        body.install
          ? { status: "found", version: body.install.version, path: body.install.path }
          : { status: "missing" },
      );
    } catch (error) {
      setState({ status: "failed", error: error instanceof Error ? error.message : String(error) });
    }
  }

  const checking = state.status === "checking";
  const status =
    state.status === "found"
      ? t("providers.opencodeFound", { version: state.version, path: shortPath(state.path) })
      : state.status === "missing"
        ? t("providers.opencodeMissing")
        : state.status === "failed"
          ? state.error
          : checking
            ? t("providers.opencodeChecking")
            : t("providers.opencodeIdle");

  const checkButton = (
    <Button
      size="sm"
      variant="secondary"
      className="shrink-0"
      disabled={checking}
      aria-busy={checking}
      onClick={() => void check()}
    >
      {checking ? <Icon icon={Loading03Icon} size={14} className="animate-spin" /> : null}
      {state.status === "idle" || checking
        ? t("providers.opencodeCheck")
        : t("providers.opencodeCheckAgain")}
    </Button>
  );

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-3">
      <div className="flex items-center gap-3">
        <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-background ring-1 ring-foreground/[0.06]">
          <ProviderIcon provider="opencode" size={18} />
          {state.status === "found" || state.status === "missing" ? (
            <span
              aria-hidden
              className={cn(
                "absolute -end-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-background",
                state.status === "found" ? "bg-success" : "bg-warning",
              )}
            />
          ) : null}
        </span>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="truncate text-sm font-medium">{t("providers.opencodeTitle")}</p>
          <p
            className={cn(
              "text-xs text-pretty break-words",
              state.status === "failed" ? "text-destructive" : "text-muted-foreground",
            )}
            title={state.status === "found" ? state.path : undefined}
          >
            {status}
          </p>
        </div>
        {/* One action fits beside the text; when OpenCode is missing, both go on their own row. */}
        {state.status === "missing" ? null : checkButton}
      </div>
      {state.status === "missing" ? (
        <div className="flex gap-2 ps-13">
          <a
            href="https://opencode.ai/download"
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ size: "sm" })}
          >
            {t("providers.opencodeDownload")}
          </a>
          {checkButton}
        </div>
      ) : null}
    </div>
  );
}

/** "/Users/ada/.opencode/bin/opencode" → "~/.opencode/bin/opencode". */
function shortPath(path: string): string {
  return path.replace(/^(\/Users\/[^/]+|\/home\/[^/]+|[A-Za-z]:\\Users\\[^\\]+)/, "~");
}
