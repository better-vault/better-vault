import { Book02Icon } from "@hugeicons/core-free-icons";
import { useTranslation } from "react-i18next";
import { Markdown } from "@/components/chat/markdown";
import { Icon } from "@/components/icon";
import type { FirstNotebook } from "./onboarding";
import { sampleQuestion } from "./sample";

/** Dawn: the vault is open, with the first answer in it when the sample was chosen. */
export function ReadyStep({ name, notebook }: { name: string; notebook: FirstNotebook | null }) {
  const { t } = useTranslation("common");
  const first = name.trim().split(/\s+/)[0];
  return (
    <>
      <div className="absolute start-6 end-6 top-[8vh] sm:start-18 sm:end-auto sm:w-[32rem] sm:max-w-[40vw]">
        <h1 className="onboarding-title text-[2.75rem] sm:text-6xl lg:text-7xl">
          {first ? t("onboarding.ready.title", { name: first }) : t("onboarding.ready.titleNoName")}
        </h1>
        <p className="mt-4 text-lg sm:text-xl">
          {notebook?.answer
            ? t("onboarding.ready.bodyAnswer")
            : notebook
              ? t("onboarding.ready.bodySource")
              : t("onboarding.ready.body")}
        </p>
      </div>
      {notebook ? (
        <section className="onboarding-window theme-light" aria-label={notebook.title}>
          <header className="flex items-center gap-2.5 px-6 pt-5 text-sm font-semibold">
            <Icon icon={Book02Icon} size={18} className="text-muted-foreground" />
            {notebook.title}
          </header>
          {notebook.answer ? (
            <div className="flex flex-col gap-6 px-6 py-6 text-lg sm:px-11">
              <p className="max-w-[85%] self-end rounded-3xl bg-muted px-5 py-3">
                {sampleQuestion}
              </p>
              <Markdown
                text={notebook.answer.text}
                passages={notebook.answer.passages}
                className="text-lg"
              />
              <figure className="max-w-xl rounded-3xl bg-card p-5 text-base shadow-xl ring-1 ring-border">
                <figcaption className="font-semibold">
                  <span className="font-mono">{notebook.answer.passages[0].n}</span>{" "}
                  {notebook.answer.passages[0].title}
                </figcaption>
                <blockquote className="mt-2 text-muted-foreground">
                  {notebook.answer.passages[0].snippet}
                </blockquote>
              </figure>
            </div>
          ) : (
            <p className="px-6 py-6 text-lg text-muted-foreground sm:px-11">
              {t("onboarding.ready.sourceAdded")}
            </p>
          )}
        </section>
      ) : null}
    </>
  );
}
