import { BulbIcon, Cancel01Icon, RefreshIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import { Nib } from "@/components/nib/nib";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Button } from "@/components/panelui/button";
import { cn } from "@/lib/utils";
import type { ToolViewerProps } from "@/studio/shared/form";
import type { QuizData } from "./definition";

const LETTERS = "ABCDEFGH";

/** One question at a time: pick an answer, see why, and get a score at the end. */
export function QuizViewer({ data }: ToolViewerProps<QuizData>) {
  const { t } = useTranslation("studio");
  const total = data.questions.length;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => data.questions.map(() => null));
  const [hint, setHint] = useState(false);
  const finished = index >= total;

  if (finished) {
    const score = answers.filter((answer, at) => answer === data.questions[at].answer).length;
    return (
      <div className="flex flex-1 flex-col items-center gap-8 pb-8">
        <NibEmpty
          pose={score * 2 >= total ? "cheer" : "yes"}
          className="pt-8 [&_p]:text-current"
          title={t("quiz.viewer.score", { score, total })}
        >
          <Button
            size="lg"
            className="bg-bird text-white"
            onClick={() => {
              setAnswers(data.questions.map(() => null));
              setIndex(0);
              setHint(false);
            }}
          >
            <Icon icon={RefreshIcon} size={16} />
            {t("quiz.viewer.retry")}
          </Button>
        </NibEmpty>
        {/* What to look at again. */}
        <ol className="flex w-full max-w-3xl flex-col gap-2">
          {data.questions.map((question, at) =>
            answers[at] === question.answer ? null : (
              <li key={at} className="rounded-3xl bg-card px-6 py-5">
                <p className="text-lg font-semibold">{question.question}</p>
                <p className="mt-1.5 flex gap-2.5 text-base">
                  <Icon icon={Tick02Icon} size={20} className="mt-0.5 shrink-0 text-success" />
                  {t("quiz.viewer.answer", { answer: question.options[question.answer] })}
                </p>
                <p className="mt-1.5 text-base opacity-80">{question.explanation}</p>
              </li>
            ),
          )}
        </ol>
      </div>
    );
  }

  const question = data.questions[index];
  const chosen = answers[index];
  const answered = chosen !== null;
  const right = chosen === question.answer;
  const next = () => {
    setIndex(index + 1);
    setHint(false);
  };

  return (
    <div className="flex flex-1 flex-col pb-4">
      <ol
        className="flex gap-1.5 px-1 pt-1"
        aria-label={t("quiz.viewer.progress", { current: index + 1, total })}
      >
        {data.questions.map((each, at) => (
          <li
            key={at}
            className={cn(
              "h-2 flex-1 rounded-full",
              answers[at] !== null
                ? answers[at] === each.answer
                  ? "bg-success"
                  : "bg-chart-4"
                : at === index
                  ? "bg-bird"
                  : "bg-card",
            )}
          />
        ))}
      </ol>

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-2 py-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-14 lg:px-8">
        <div className="hidden min-h-0 items-end justify-center lg:flex">
          <Nib
            pose={answered ? (right ? "yes" : "puzzled") : "think"}
            className="max-h-[32rem] max-w-full object-contain object-bottom"
          />
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-[1.0625rem] tabular-nums">
            {t("quiz.viewer.progress", { current: index + 1, total })}
          </p>
          <h3 className="mt-2.5 text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-[2.75rem]">
            {question.question}
          </h3>
          <div
            role="radiogroup"
            aria-label={question.question}
            className="mt-7 grid gap-3.5 sm:grid-cols-2"
          >
            {question.options.map((option, at) => {
              const correct = at === question.answer;
              const picked = at === chosen;
              return (
                <button
                  key={at}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  disabled={answered}
                  onClick={() =>
                    setAnswers((list) => list.map((value, i) => (i === index ? at : value)))
                  }
                  className={cn(
                    "flex min-h-24 cursor-pointer items-center gap-4 rounded-[1.625rem] bg-card px-6 py-5 text-start text-lg leading-snug font-semibold transition-[background-color,color,opacity,translate] outline-none sm:min-h-31 sm:text-[1.3125rem]",
                    "not-disabled:hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-bird disabled:cursor-default motion-reduce:transition-none",
                    answered && correct && "bg-on-pad text-white",
                    answered && picked && !correct && "bg-peach",
                    answered && !picked && !correct && "opacity-55",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-pad text-lg",
                      answered && correct && "bg-success text-white",
                      answered && picked && !correct && "bg-chart-4 text-on-pad",
                    )}
                  >
                    {answered && correct ? (
                      <Icon icon={Tick02Icon} size={22} />
                    ) : answered && picked ? (
                      <Icon icon={Cancel01Icon} size={22} />
                    ) : (
                      LETTERS[at]
                    )}
                  </span>
                  {option}
                </button>
              );
            })}
          </div>

          <div
            aria-live="polite"
            className="mt-4 flex min-h-32 flex-wrap items-center gap-x-7 gap-y-4 rounded-[1.625rem] bg-card px-7 py-6"
          >
            {answered ? (
              <>
                <div className="min-w-60 flex-1">
                  <p className="text-xl font-semibold">
                    {right ? t("quiz.viewer.correct") : t("quiz.viewer.incorrect")}
                  </p>
                  <p className="mt-1 text-lg leading-normal">{question.explanation}</p>
                </div>
                <Button
                  size="lg"
                  autoFocus
                  className="h-14 rounded-2xl bg-bird px-6 text-base text-white"
                  onClick={next}
                >
                  {index + 1 === total ? t("quiz.viewer.finish") : t("quiz.viewer.next")}
                </Button>
              </>
            ) : hint ? (
              <p className="flex items-start gap-3 text-lg leading-normal">
                <Icon icon={BulbIcon} size={22} className="mt-0.5 shrink-0" />
                {question.hint}
              </p>
            ) : question.hint ? (
              <>
                <p className="flex-1 text-lg">{t("quiz.viewer.hintOffer")}</p>
                <Button variant="ghost" size="lg" onClick={() => setHint(true)}>
                  <Icon icon={BulbIcon} size={18} />
                  {t("quiz.viewer.showHint")}
                </Button>
              </>
            ) : (
              <p className="text-lg">{t("quiz.viewer.pick")}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
