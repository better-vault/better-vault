import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import { Field } from "@/components/common/field";
import { Select } from "@/components/panelui/select";
import { Sheet } from "@/components/panelui/sheet";
import { saveLanguage } from "@/components/providers/i18n-provider";
import { updateSettings, useSettings } from "@/lib/db/settings";
import { languages } from "@/lib/i18n/config";
import { repositoryUrl } from "@/lib/version";
import { LanguageField } from "@/studio/shared/fields";

export function LanguagePanel() {
  const { t, i18n } = useTranslation("settings");
  const settings = useSettings();
  const interfaceId = useId();
  const items = useMemo(
    () => languages.map((language) => ({ value: language.code, label: language.nativeName })),
    [],
  );

  return (
    <>
      <Sheet.Header title={t("language.title")} description={t("language.description")} />
      <Sheet.Body>
        <Field label={t("language.interface")} htmlFor={interfaceId}>
          <Select
            items={items}
            value={i18n.resolvedLanguage ?? i18n.language}
            onValueChange={(code) => {
              if (typeof code !== "string") return;
              saveLanguage(code);
              void i18n.changeLanguage(code);
            }}
          >
            <Select.Trigger id={interfaceId} className="w-full">
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              {languages.map((language) => (
                <Select.Item
                  key={language.code}
                  value={language.code}
                  lang={language.code}
                  dir={language.dir}
                >
                  {language.nativeName}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        </Field>
        <a
          href={`${repositoryUrl}#-translating`}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {t("language.helpTranslate")}
          <Icon icon={ArrowUpRight01Icon} size={14} className="rtl:-scale-x-100" />
        </a>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6">
          <LanguageField
            label={t("language.answers.title")}
            autoLabel={t("language.answers.auto")}
            value={settings?.answerLanguage ?? "auto"}
            onChange={(code) =>
              void updateSettings((next) => {
                next.answerLanguage = code;
              })
            }
          />
          <p className="text-xs text-muted-foreground">{t("language.answers.description")}</p>
        </div>
      </Sheet.Body>
    </>
  );
}
