import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { PixelScene, type PixelSceneName } from "@/components/pixel/pixel-scene";
import { usePixelWipe } from "@/components/pixel/use-pixel-wipe";
import { useStoreQuery } from "@/lib/db/live";
import { updateProfile, useProfile } from "@/lib/db/profile";
import { store } from "@/lib/db/store";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ModelStep, type ModelChoice } from "./model-step";
import { NameStep } from "./name-step";
import { ReadyStep } from "./ready-step";
import type { SampleAnswer } from "./sample";
import { SourceStep } from "./source-step";

const KEY = "onboarding";

/**
 * The first screens of the app: one night in five pixel scenes. Evening at
 * the vault, its door with your name on the sign, three lights that could
 * answer you, the library for a first source, and dawn with a first answer.
 * Every step can be left for later; the app works fully without any of them.
 */
export function OnboardingGate() {
  const done = useStoreQuery(
    async () => ((await store().getSetting(KEY)) as { done?: boolean } | undefined)?.done === true,
    [],
    ["settings"],
  );
  if (done !== false) return null;
  return <Onboarding />;
}

const finish = () => store().putSetting(KEY, { done: true, at: Date.now() });

const steps = ["welcome", "name", "model", "source", "ready"] as const;
type Step = (typeof steps)[number];

const scenes: Record<Step, PixelSceneName> = {
  welcome: "evening",
  name: "door",
  model: "lights",
  source: "library",
  ready: "dawn",
};

/** What the source step made. */
export interface FirstNotebook {
  notebookId: string;
  title: string;
  /** The sample's question, already answered. */
  answer?: SampleAnswer;
}

function Onboarding() {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const profile = useProfile();
  const { canvas, wipe, width, height } = usePixelWipe();
  const [step, setStep] = useState<Step>("welcome");
  const [name, setName] = useState<string | null>(null);
  const [choice, setChoice] = useState<ModelChoice>("account");
  const [notebook, setNotebook] = useState<FirstNotebook | null>(null);
  const shownName = name ?? profile?.name ?? "";
  const at = steps.indexOf(step);

  // The next scene is fetched ahead, so it is there when the cells clear.
  useEffect(() => {
    const next = steps[at + 1];
    if (next) new Image().src = `/art/scenes/${scenes[next]}.webp`;
  }, [at]);

  const go = (next: Step) => wipe(() => setStep(next));
  const saveName = async () => {
    if (name !== null && name.trim() !== (profile?.name ?? ""))
      await updateProfile({ name: name.trim() });
  };

  const later = async () => {
    await saveName();
    await finish();
  };
  const start = async () => {
    await finish();
    if (notebook) await navigate(routes.notebook(notebook.notebookId));
  };

  return (
    <div
      role="dialog"
      aria-modal
      aria-label={t("onboarding.label")}
      className="onboarding fixed inset-0 z-40 overflow-hidden bg-night text-white"
      data-step={step}
      data-choice={choice}
    >
      <div className="onboarding-scene">
        <PixelScene key={step} name={scenes[step]} className="absolute inset-0 size-full" />
        {step === "name" ? (
          <NameStep.Sign name={shownName} onName={setName} onDone={() => go("model")} />
        ) : null}
      </div>

      <div className="pointer-events-none relative z-10 h-full *:pointer-events-auto">
        {step === "welcome" ? (
          <div className="flex flex-col items-start px-6 pt-[12vh] sm:items-center sm:pt-[18vh] sm:text-center">
            <h1 className="onboarding-title text-7xl sm:text-8xl lg:text-9xl">
              {t("onboarding.welcome.title")}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-pretty sm:text-xl">
              {t("onboarding.welcome.body")}
            </p>
            <button type="button" className="onboarding-next mt-8" onClick={() => go("name")}>
              {t("onboarding.welcome.open")}
            </button>
          </div>
        ) : step === "name" ? (
          <NameStep name={shownName} />
        ) : step === "model" ? (
          <ModelStep choice={choice} onChoice={setChoice} />
        ) : step === "source" ? (
          <SourceStep
            onDone={(made) => {
              setNotebook(made);
              go("ready");
            }}
          />
        ) : (
          <ReadyStep name={shownName} notebook={notebook} />
        )}
      </div>

      {step === "welcome" ? null : (
        <footer className="onboarding-foot">
          <ol className="flex flex-1 gap-2" aria-label={t("onboarding.progress")}>
            {steps.map((each, index) => (
              <li
                key={each}
                aria-current={each === step ? "step" : undefined}
                className={cn("size-3.5", index <= at ? "bg-lamp" : "bg-night-line/45")}
              >
                <span className="sr-only">
                  {t("onboarding.stepOf", { step: index + 1, total: steps.length })}
                </span>
              </li>
            ))}
          </ol>
          {step === "ready" ? null : (
            <button type="button" className="onboarding-later" onClick={() => void later()}>
              {t("onboarding.later")}
            </button>
          )}
          {step === "source" ? (
            <button type="button" className="onboarding-next" onClick={() => go("ready")}>
              {t("onboarding.source.skip")}
            </button>
          ) : (
            <button
              type="button"
              className="onboarding-next"
              onClick={() => {
                if (step === "ready") return void start();
                if (step === "name") void saveName();
                go(steps[at + 1]);
              }}
            >
              {step === "ready" ? t("onboarding.finish") : t("onboarding.next")}
            </button>
          )}
        </footer>
      )}

      <canvas
        ref={canvas}
        width={width}
        height={height}
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 size-full text-night [image-rendering:pixelated]"
      />
    </div>
  );
}
