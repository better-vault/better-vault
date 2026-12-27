import { Loading03Icon } from "@hugeicons/core-free-icons";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import type { SourceFormat } from "@/lib/sources/formats";
import { cn } from "@/lib/utils";
import { ArtBadge, CardArt, cardSurface, Line, MarkedLines, Sheet } from "./card-art";
import { useLitSource } from "./lit-source";

/** One source an answer read or searched. */
export interface Reference {
  /** The source's id, which its citations share, or a web page's address. */
  key: string;
  /** The answer's own numbers for it; none when it is not cited. */
  numbers: number[];
  title: string;
  /** Where it is from: a kind of source, or a web site's host. */
  place: string;
  /** What it is, for its picture. */
  format: SourceFormat;
  /** A web page, opened in a new tab. */
  href?: string;
  /** A notebook source, opened in the reader. */
  onOpen?: () => void;
}

/** Cards shown before the tile that holds the rest. */
const FIRST = 3;
/** Numbers shown on a card before "+2". */
const NUMBERS = 4;

/** "Searching the web for …", while the provider's search runs. */
export function SearchStatus({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
      <Icon icon={Loading03Icon} size={16} className="animate-spin motion-reduce:animate-none" />
      {label}
    </p>
  );
}

/**
 * The sources behind an answer, in a row under it. Each looks like what it
 * is, with the passage used marked on it, and carries the same numbers as
 * the answer; pointing at one lights its numbers in the text, and the other
 * way round. Notebook sources open in the reader, web pages in a new tab.
 */
export function AnswerReferences({ references }: { references: Reference[] }) {
  const { t } = useTranslation("chat");
  const [all, setAll] = useState(false);
  const listId = useId();
  if (references.length === 0) return null;
  const more = references.length - FIRST;
  const tile =
    "flex h-10 w-full cursor-pointer items-center justify-center rounded-[1.125rem] bg-foreground/7 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-foreground/11 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring @xl:h-21";

  return (
    <div className="@container">
      <ul
        id={listId}
        aria-label={t("sources.title")}
        className={cn(
          "grid gap-2",
          more > 0 && !all ? "@xl:grid-cols-[repeat(3,minmax(0,1fr))_3.75rem]" : "@xl:grid-cols-3",
        )}
      >
        {(all ? references : references.slice(0, FIRST)).map((reference) => (
          <li key={reference.key} className="min-w-0">
            <ReferenceCard reference={reference} />
          </li>
        ))}
        {more > 0 ? (
          <li className="min-w-0">
            <button
              type="button"
              aria-expanded={all}
              aria-controls={listId}
              aria-label={
                all ? t("sources.showFewer") : t("sources.showAll", { count: references.length })
              }
              onClick={() => setAll((value) => !value)}
              className={tile}
            >
              {all ? t("sources.showFewer") : <span dir="ltr">+{more}</span>}
            </button>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

function ReferenceCard({ reference }: { reference: Reference }) {
  const { t } = useTranslation("chat");
  const { title, numbers, place, format, href, onOpen } = reference;
  const { lit, props } = useLitSource(reference.key);
  const className = cn(
    cardSurface,
    "flex h-21 w-full cursor-pointer items-center pe-3.5 text-start transition-colors outline-none hover:bg-foreground/11 focus-visible:ring-2 focus-visible:ring-ring data-lit:bg-foreground/11",
  );
  const body = (
    <>
      <ReferenceArt format={format} />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="line-clamp-2 text-sm leading-[1.3] font-semibold text-balance wrap-anywhere">
          {title}
        </span>
        {numbers.length > 0 ? (
          <span className="flex items-center gap-1">
            <span className="sr-only">
              {place}, {t("sources.cited", { count: numbers.length })}:
            </span>
            {numbers.slice(0, NUMBERS).map((n) => (
              <span
                key={n}
                className="flex h-5 min-w-5 items-center justify-center rounded-[0.4375rem] bg-foreground/13 px-1.25 font-mono text-xs font-medium tabular-nums transition-colors group-hover/card:bg-info group-hover/card:text-info-foreground group-data-lit/card:bg-info group-data-lit/card:text-info-foreground"
              >
                {n}
              </span>
            ))}
            {numbers.length > NUMBERS ? (
              <span dir="ltr" className="text-xs text-muted-foreground tabular-nums">
                +{numbers.length - NUMBERS}
              </span>
            ) : null}
          </span>
        ) : (
          <span className="truncate text-[0.8125rem] text-muted-foreground">{place}</span>
        )}
      </span>
    </>
  );
  const state = { "data-lit": lit ? "" : undefined, className, ...props };
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" title={t("sources.openPage")} {...state}>
      {body}
    </a>
  ) : (
    <button type="button" onClick={onOpen} {...state}>
      {body}
    </button>
  );
}

/** What the source looks like: a page, slides, a web page or a video with its transcript. */
function ReferenceArt({ format }: { format: SourceFormat }) {
  const badge = <ArtBadge kind={format} className="top-11.5" />;
  if (format === "pptx")
    return (
      <CardArt className="@max-3xl:-ms-1.5">
        <Sheet className="start-3 h-auto w-16 overflow-visible rounded-none bg-transparent p-0 shadow-none">
          {[true, false].map((marked) => (
            <span
              key={String(marked)}
              className="flex h-10.5 shrink-0 flex-col gap-1.5 rounded-md bg-(--vault-sheet) p-2 shadow-[0_1px_3px_oklch(0_0_0/0.2)]"
            >
              <Line heading />
              {marked ? <MarkedLines /> : null}
            </span>
          ))}
        </Sheet>
        {badge}
      </CardArt>
    );
  const web = format === "web";
  const video = format === "youtube";
  return (
    <CardArt className="@max-3xl:-ms-1.5">
      <Sheet className={cn((web || video) && "start-3 w-15")}>
        {web ? (
          <span className="-mx-1.75 -mt-2.25 mb-px flex shrink-0 gap-0.75 bg-(--vault-sheet-ink)/45 px-1.5 py-1">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="size-1 rounded-full bg-[color-mix(in_oklab,var(--vault-sheet-ink)_80%,var(--vault-shade))]"
              />
            ))}
          </span>
        ) : null}
        {video ? (
          <span className="-mx-1 -mt-1.5 mb-px flex h-8 shrink-0 items-center justify-center rounded-sm bg-(--vault-sheet-ink)">
            <span className="ms-0.5 h-3 w-2.5 bg-(--vault-sheet) [clip-path:polygon(0_0,100%_50%,0_100%)]" />
          </span>
        ) : (
          <Line heading />
        )}
        <Line />
        <MarkedLines />
        <Line />
        <Line className="w-[70%]" />
        <Line />
      </Sheet>
      {badge}
    </CardArt>
  );
}
