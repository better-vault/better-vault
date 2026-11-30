import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  RefreshIcon,
  ShuffleIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import { Nib } from "@/components/nib/nib";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Button } from "@/components/panelui/button";
import { cn } from "@/lib/utils";
import type { ToolViewerProps } from "@/studio/shared/form";
import type { FlashcardsData } from "./definition";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function shuffled(list: number[]): number[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Cards one at a time: flip to see the answer, then mark whether you knew it. */
export function FlashcardsViewer({ data }: ToolViewerProps<FlashcardsData>) {
  const { t } = useTranslation("studio");
  const [order, setOrder] = useState(() => range(data.cards.length));
  const [position, setPosition] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<number>>(new Set());
  const [missed, setMissed] = useState<Set<number>>(new Set());
  const finished = position >= order.length;
  const card = data.cards[order[position]];

  const go = useCallback(
    (to: number) => {
      setPosition(Math.max(0, Math.min(order.length, to)));
      setFlipped(false);
    },
    [order.length],
  );

  const mark = useCallback(
    (knewIt: boolean) => {
      const index = order[position];
      setKnown((set) => {
        const next = new Set(set);
        if (knewIt) next.add(index);
        else next.delete(index);
        return next;
      });
      setMissed((set) => {
        const next = new Set(set);
        if (knewIt) next.delete(index);
        else next.add(index);
        return next;
      });
      go(position + 1);
    },
    [order, position, go],
  );

  const restart = (cards: number[]) => {
    setOrder(cards);
    setKnown(new Set());
    setMissed(new Set());
    setPosition(0);
    setFlipped(false);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, [contenteditable], [role=dialog]")
      )
        return;
      if (event.key === " ") {
        event.preventDefault();
        if (!finished) setFlipped((value) => !value);
      } else if (event.key === "ArrowRight") go(position + 1);
      else if (event.key === "ArrowLeft") go(position - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished, go, position]);

  if (finished) {
    const missedList = [...missed];
    return (
      <NibEmpty
        pose="cheer"
        className="flex-1 [&_p]:text-current"
        title={t("flashcards.viewer.finished", { known: known.size, total: order.length })}
      >
        {missedList.length > 0 ? (
          <Button size="lg" className="bg-bird text-white" onClick={() => restart(missedList)}>
            {t("flashcards.viewer.practiceMissed", { count: missedList.length })}
          </Button>
        ) : null}
        <Button
          size="lg"
          variant="secondary"
          className="bg-card"
          onClick={() => restart(range(data.cards.length))}
        >
          <Icon icon={RefreshIcon} size={16} />
          {t("flashcards.viewer.restart")}
        </Button>
      </NibEmpty>
    );
  }

  const side =
    "hidden size-16 shrink-0 cursor-pointer items-center justify-center rounded-3xl bg-card outline-none hover:bg-card/80 focus-visible:ring-4 focus-visible:ring-bird disabled:cursor-default disabled:opacity-45 sm:flex";
  const answer =
    "flex h-16 flex-1 cursor-pointer items-center justify-center gap-3 rounded-3xl bg-card px-4 text-base font-semibold outline-none hover:bg-card/80 focus-visible:ring-4 focus-visible:ring-bird sm:h-19 sm:text-xl";
  return (
    <div className="flex flex-1 flex-col pb-4">
      <ol
        className="flex gap-1.5 px-1 pt-1"
        aria-label={t("flashcards.viewer.progress", { current: position + 1, total: order.length })}
      >
        {order.map((index, at) => (
          <li
            key={index}
            className={cn(
              "h-2 flex-1 rounded-full",
              at === position
                ? "bg-bird"
                : known.has(index)
                  ? "bg-success"
                  : missed.has(index)
                    ? "bg-chart-4"
                    : "bg-card",
            )}
          />
        ))}
      </ol>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-5 pt-24 pb-4">
        <div className="flex items-center gap-8">
          <button
            type="button"
            className={side}
            aria-label={t("flashcards.viewer.previous")}
            disabled={position === 0}
            onClick={() => go(position - 1)}
          >
            <Icon icon={ArrowLeft01Icon} size={24} className="rtl:rotate-180" />
          </button>
          <div className="relative min-w-0 flex-1">
            <Nib
              pose="peek"
              className={cn(
                "absolute bottom-full left-1/2 -mb-7 w-40 -translate-x-1/2 transition-transform duration-300 motion-reduce:transition-none sm:w-48",
                flipped && "-translate-y-3",
              )}
            />
            <span
              aria-hidden
              className="absolute inset-0 translate-y-7 scale-[0.92] rounded-[2.25rem] bg-card/50"
            />
            <span
              aria-hidden
              className="absolute inset-0 translate-y-3.5 scale-[0.96] rounded-[2.25rem] bg-card/75"
            />
            <button
              key={card === undefined ? "none" : order[position]}
              type="button"
              onClick={() => setFlipped((value) => !value)}
              aria-label={flipped ? t("flashcards.viewer.flipBack") : t("flashcards.viewer.flip")}
              className="group relative w-full cursor-pointer outline-none [perspective:1800px]"
            >
              <span
                className={cn(
                  "relative grid min-h-72 w-full transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] transform-3d motion-reduce:transition-none sm:aspect-[16/9]",
                  flipped && "rotate-x-180",
                )}
              >
                <span className="col-start-1 row-start-1 flex flex-col items-center justify-center rounded-[2.25rem] bg-card p-8 text-center text-2xl leading-tight font-semibold tracking-tight text-balance backface-hidden group-focus-visible:ring-4 group-focus-visible:ring-bird sm:p-14 sm:text-[2.5rem]">
                  <span className="my-auto">{card.front}</span>
                  <span className="text-base font-normal tracking-normal opacity-70">
                    {t("flashcards.viewer.flipHint")}
                  </span>
                </span>
                <span className="col-start-1 row-start-1 flex rotate-x-180 items-center justify-center rounded-[2.25rem] bg-on-pad p-8 text-center text-2xl leading-tight font-semibold tracking-tight text-balance text-white backface-hidden sm:p-14 sm:text-[2.5rem]">
                  {card.back}
                </span>
              </span>
            </button>
          </div>
          <button
            type="button"
            className={side}
            aria-label={t("flashcards.viewer.next")}
            onClick={() => go(position + 1)}
          >
            <Icon icon={ArrowRight01Icon} size={24} className="rtl:rotate-180" />
          </button>
        </div>

        <div className="mx-auto mt-10 flex w-full max-w-[47.5rem] gap-3.5">
          <button type="button" className={answer} onClick={() => mark(false)}>
            <Icon icon={RefreshIcon} size={22} />
            {t("flashcards.viewer.missed")}
            <span className="font-mono text-base font-medium opacity-60">{missed.size}</span>
          </button>
          <button type="button" className={answer} onClick={() => mark(true)}>
            <Icon icon={Tick02Icon} size={22} className="text-success" />
            {t("flashcards.viewer.knew")}
            <span className="font-mono text-base font-medium opacity-60">{known.size}</span>
          </button>
        </div>
      </div>

      <div className="grid items-center gap-2 text-center sm:grid-cols-[1fr_auto_1fr] sm:px-2">
        <span className="flex justify-center gap-1 sm:justify-start">
          <Button variant="ghost" onClick={() => restart(shuffled(range(data.cards.length)))}>
            <Icon icon={ShuffleIcon} size={18} />
            {t("flashcards.viewer.shuffle")}
          </Button>
          <Button variant="ghost" onClick={() => restart(range(data.cards.length))}>
            <Icon icon={RefreshIcon} size={18} />
            {t("flashcards.viewer.restart")}
          </Button>
        </span>
        <span className="tabular-nums">
          {t("flashcards.viewer.progress", { current: position + 1, total: order.length })}
        </span>
        <span className="hidden text-end text-[0.9375rem] opacity-80 sm:block">
          {t("flashcards.viewer.hint")}
        </span>
      </div>
    </div>
  );
}
