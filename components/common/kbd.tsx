import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** A key, shown inside a button or beside a command: the shortcut that does the same. */
export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-muted px-1 font-sans text-[0.6875rem] font-medium text-muted-foreground ring-1 ring-border ring-inset",
        className,
      )}
      {...props}
    />
  );
}
