import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Nib, type NibPose } from "./nib";

interface NibEmptyProps {
  pose: NibPose;
  title: ReactNode;
  text?: ReactNode;
  /** Actions for this state. */
  children?: ReactNode;
  /** `s` for panels, menus and dialogs. */
  size?: "m" | "s";
  className?: string;
  imageClassName?: string;
  heading?: "h1" | "h2" | "h3";
  detail?: ReactNode;
  layout?: "stack" | "inline";
}

/** A place with nothing in it yet, or waiting, or gone wrong: Nib, a title, a line, what to do. */
export function NibEmpty({
  pose,
  title,
  text,
  children,
  size = "m",
  className,
  imageClassName,
  heading: Heading = "h2",
  detail,
  layout = "stack",
}: NibEmptyProps) {
  const small = size === "s";
  const inline = layout === "inline";
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center p-5 text-center",
        small ? "text-sm" : "text-base",
        inline && "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 text-start",
        className,
      )}
    >
      <Nib
        pose={pose}
        className={cn(
          "max-w-full object-contain",
          small ? "h-32" : "h-44 sm:h-60 lg:h-72",
          imageClassName,
        )}
      />
      <div className={cn("min-w-0", small ? "mt-3" : "mt-6", inline && "mt-0")}>
        <Heading
          className={cn(
            "font-semibold tracking-tight text-balance wrap-anywhere",
            small ? "text-lg" : "text-2xl sm:text-[2.125rem] sm:leading-tight",
          )}
        >
          {title}
        </Heading>
        {text ? (
          <p
            className={cn(
              "mx-auto mt-2 max-w-md text-balance wrap-anywhere opacity-80",
              inline && "mt-1",
            )}
          >
            {text}
          </p>
        ) : null}
      </div>
      {detail}
      {children ? (
        <div className={cn("flex flex-wrap justify-center gap-2.5", small ? "mt-3.5" : "mt-6")}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
