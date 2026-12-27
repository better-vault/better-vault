import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconSvgElement } from "@/components/icon";
import { kindIcon, kindMark } from "@/components/home/vault-tiles";
import type { FileKind } from "@/lib/files/kinds";
import { cn } from "@/lib/utils";

/**
 * The pictures in the chat's cards: a file, a source, a change waiting for an
 * OK. Each is a sheet of paper leaning out of the card's foot, with a badge
 * that says what it is. The card is a `group/card`: pointing at it, or
 * setting `data-lit` on it, lifts the sheet.
 */

/** The surface every card in the chat shares: no border, a shade of the page. */
export const cardSurface = "group/card relative overflow-hidden rounded-[1.125rem] bg-foreground/7";

/** The room for the picture at the start of a card. */
export function CardArt({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      className={cn("relative block w-23 shrink-0 self-stretch overflow-hidden", className)}
      {...props}
    />
  );
}

/** A sheet of paper. `start-*`, `w-*` and a ground can be changed for other kinds of page. */
export function Sheet({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "absolute start-5 top-3.5 flex h-24 w-12 -rotate-5 flex-col gap-1.25 overflow-hidden rounded-t-[0.4375rem] bg-(--vault-sheet) px-1.75 py-2.25 shadow-[0_1px_3px_oklch(0_0_0/0.2)]",
        "transition-transform duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
        "group-hover/card:-translate-y-1.25 group-hover/card:-rotate-2 group-data-lit/card:-translate-y-1.25 group-data-lit/card:-rotate-2",
        className,
      )}
      {...props}
    />
  );
}

/** One line of writing on a sheet; the first is a heading. */
export function Line({ heading, className }: { heading?: boolean; className?: string }) {
  return (
    <span
      data-line=""
      className={cn(
        "block h-0.75 w-full shrink-0 rounded-full bg-(--vault-sheet-ink)",
        heading && "w-[62%] bg-[color-mix(in_oklab,var(--vault-sheet-ink)_60%,var(--vault-shade))]",
        className,
      )}
    />
  );
}

/** The passage an answer used, marked on the sheet. */
export function MarkedLines() {
  return (
    <span className="-mx-1 -my-px flex shrink-0 flex-col gap-1 rounded-sm bg-[color-mix(in_oklab,var(--info)_24%,var(--vault-sheet))] p-1">
      <Line className="bg-info" />
      <Line className="w-[70%] bg-info" />
    </span>
  );
}

/** The badge at the sheet's corner: a format's own mark, or an icon. */
export function ArtBadge({
  kind,
  icon,
  className,
}: {
  kind?: FileKind;
  icon?: IconSvgElement;
  className?: string;
}) {
  const mark = kind && kindMark(kind);
  return (
    <span
      className={cn(
        "absolute start-12.5 top-9.5 flex size-7 items-center justify-center rounded-lg bg-(--vault-sheet) text-(--vault-shade) shadow-[0_1px_4px_oklch(0_0_0/0.22)]",
        className,
      )}
    >
      {mark ? (
        <img src={mark} alt="" draggable={false} className="size-5 object-contain" />
      ) : (
        <Icon icon={icon ?? kindIcon(kind ?? "other")} size={18} />
      )}
    </span>
  );
}

/** A whole page of writing, for a file. */
export function WrittenSheet({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Sheet className={className}>
      <Line heading />
      <Line />
      <Line className="w-[84%]" />
      {children ?? (
        <>
          <Line />
          <Line className="w-[70%]" />
        </>
      )}
    </Sheet>
  );
}
