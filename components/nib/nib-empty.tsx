import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Nib, type NibPose } from "./nib";

interface NibEmptyProps {
  pose: NibPose;
  title: ReactNode;
  text?: ReactNode;
  /** Up to two buttons. */
  children?: ReactNode;
  /** `s` for panels, menus and dialogs. */
  size?: "m" | "s";
  className?: string;
}

/** A place with nothing in it yet, or waiting, or gone wrong: Nib, a title, a line, what to do. */
export function NibEmpty({ pose, title, text, children, size = "m", className }: NibEmptyProps) {
  const small = size === "s";
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center p-5 text-center",
        small ? "text-sm" : "text-base",
        className,
      )}
    >
      <Nib
        pose={pose}
        className={cn("max-w-full object-contain", small ? "h-32" : "h-44 sm:h-60 lg:h-72")}
      />
      <h2
        className={cn(
          "font-semibold tracking-tight text-balance",
          small ? "mt-3 text-lg" : "mt-6 text-2xl sm:text-[2rem] sm:leading-tight",
        )}
      >
        {title}
      </h2>
      {text ? <p className="mt-2 max-w-md text-balance text-muted-foreground">{text}</p> : null}
      {children ? (
        <div className={cn("flex flex-wrap justify-center gap-2.5", small ? "mt-3.5" : "mt-6")}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
