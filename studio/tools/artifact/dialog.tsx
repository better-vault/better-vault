import {
  BulbIcon,
  PencilEdit02Icon,
  PuzzleIcon,
  SlidersHorizontalIcon,
} from "@hugeicons/core-free-icons";
import { useTranslation } from "react-i18next";
import { FocusField, OptionCards } from "@/studio/shared/fields";
import type { ToolFormProps } from "@/studio/shared/form";
import type { ArtifactOptions } from "./definition";

const ICONS = {
  explainer: BulbIcon,
  simulator: SlidersHorizontalIcon,
  practice: PuzzleIcon,
  custom: PencilEdit02Icon,
};

export function ArtifactForm({ value, onChange }: ToolFormProps<ArtifactOptions>) {
  const { t } = useTranslation("studio");
  const custom = value.kind === "custom";

  return (
    <>
      <OptionCards
        label={t("artifact.kind")}
        value={value.kind}
        onChange={(kind) => onChange({ ...value, kind })}
        options={(["custom", "explainer", "simulator", "practice"] as const).map((kind) => ({
          value: kind,
          title: t(`artifact.kinds.${kind}.name`),
          description: t(`artifact.kinds.${kind}.description`),
          icon: ICONS[kind],
        }))}
      />
      <FocusField
        label={custom ? t("artifact.instructions") : t("artifact.refine")}
        placeholder={t(custom ? "artifact.instructionsPlaceholder" : "artifact.refinePlaceholder")}
        value={value.instructions}
        onChange={(instructions) => onChange({ ...value, instructions })}
        optional={!custom}
        rows={custom ? 4 : 2}
      />
      <p className="text-xs text-muted-foreground">{t("artifact.note")}</p>
    </>
  );
}
