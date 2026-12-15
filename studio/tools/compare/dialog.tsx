import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Checkbox } from "@/components/ui/checkbox";
import { getSources } from "@/lib/db/sources";
import { FocusField } from "@/studio/shared/fields";
import type { ToolFormProps } from "@/studio/shared/form";
import type { CompareOptions } from "./definition";

export function CompareForm({ value, onChange, sourceIds }: ToolFormProps<CompareOptions>) {
  const { t } = useTranslation("studio");
  const [titles, setTitles] = useState<Record<string, string>>({});
  const sourceKey = sourceIds.join("\u0000");
  useEffect(() => {
    let active = true;
    void getSources(sourceKey ? sourceKey.split("\u0000") : []).then((sources) => {
      if (active) setTitles(Object.fromEntries(sources.map((source) => [source.id, source.title])));
    });
    return () => {
      active = false;
    };
  }, [sourceKey]);
  const chosen = new Set(value.sourceIds);
  return (
    <>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">{t("compare.sourcesLabel")}</legend>
        <p className="text-sm text-muted-foreground">{t("compare.sourcesHint")}</p>
        {sourceIds.map((id) => (
          <label
            key={id}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 text-sm"
          >
            <Checkbox
              checked={chosen.has(id)}
              disabled={!chosen.has(id) && chosen.size >= 4}
              onCheckedChange={(checked) =>
                onChange({
                  ...value,
                  sourceIds: checked
                    ? [...value.sourceIds, id]
                    : value.sourceIds.filter((sourceId) => sourceId !== id),
                })
              }
            />
            <span className="min-w-0 truncate">{titles[id] ?? id}</span>
          </label>
        ))}
      </fieldset>
      <FocusField
        label={t("compare.aspectsLabel")}
        placeholder={t("compare.aspectsPlaceholder")}
        value={value.aspects}
        onChange={(aspects) => onChange({ ...value, aspects: aspects.slice(0, 4000) })}
      />
    </>
  );
}
