import { useTranslation } from "react-i18next";
import { ModelPicker } from "@/components/panelui/model-picker";
import { ProviderIcon } from "@/components/provider-icon";
import {
  chatProviderIds,
  modelKey,
  parseModelKey,
  providers,
  type Effort,
  type ModelRef,
} from "@/lib/ai/catalog";
import type { ChatMessage } from "@/lib/chat/types";
import {
  availableModels,
  effortFor,
  updateProvider,
  updateSettings,
  usesChatGPT,
  type AppSettings,
} from "@/lib/db/settings";
import { ContextUsage } from "./context-usage";

/**
 * The model picker in a prompt's footer, shared by the notebook chat and the
 * bots, so both list models, tags and favourites the same way. Its foot holds
 * the model's effort and how much of its context the chat uses.
 */
export function ComposerModelPicker({
  settings,
  model,
  onChange,
  messages,
  busy,
}: {
  settings: AppSettings;
  model: ModelRef;
  onChange: (next: ModelRef) => void;
  /** The chat so far, for how much of the context it uses. */
  messages: ChatMessage[];
  /** A reply is being written. */
  busy: boolean;
}) {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation();
  const { t: tSettings } = useTranslation("settings");
  const models = availableModels(settings);
  if (models.length === 0) return null;

  const items = models.map((ref) => {
    const info = providers[ref.provider];
    return {
      value: modelKey(ref),
      label: ref.modelId,
      provider: ref.provider,
      note: usesChatGPT(settings, ref.provider) ? tSettings("chatgpt.planLabel") : undefined,
      contextWindow: settings.providers[ref.provider].contextTokens[ref.modelId],
      supportsEffort: info.efforts.length > 0,
      tags: [
        ...(info.webSearch ? [t("modelTags.web")] : []),
        ...(info.local ? [t("modelTags.local")] : []),
      ],
    };
  });
  const efforts = providers[model.provider].efforts;
  const pickerProviders = chatProviderIds
    .filter((id) => models.some((ref) => ref.provider === id))
    .map((id) => ({
      value: id,
      label: providers[id].name,
      icon: <ProviderIcon provider={id} size={20} />,
    }));

  return (
    <ModelPicker
      variant="rail"
      items={items}
      providers={pickerProviders}
      value={modelKey(model)}
      label={t("model")}
      favorites={settings.favoriteModels}
      onFavoritesChange={(favorites) =>
        void updateSettings((saved) => void (saved.favoriteModels = favorites))
      }
      efforts={efforts.map((level) => ({
        value: level,
        label: tCommon(`effort.levels.${level}`),
        description: tCommon(`effort.hints.${level}`),
      }))}
      effort={efforts.length > 0 ? effortFor(settings, model.provider) : null}
      onEffortChange={(level) => void updateProvider(model.provider, { effort: level as Effort })}
      onValueChange={(key) => {
        const next = parseModelKey(key);
        if (next) onChange(next);
      }}
    >
      <ModelPicker.Trigger
        appearance="ghost"
        showEffort
        className="max-w-64 max-sm:max-w-40"
        placeholder={t("chooseModel")}
      />
      <ModelPicker.Content side="top" placeholder={t("searchModels")} emptyText={t("noModels")}>
        <ModelPicker.Footer>
          <ModelPicker.Effort
            label={tCommon("effort.label")}
            unsupportedText={tCommon("effort.fixed")}
          />
          <ContextUsage messages={messages} settings={settings} model={model} busy={busy} />
        </ModelPicker.Footer>
      </ModelPicker.Content>
    </ModelPicker>
  );
}
