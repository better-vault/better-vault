import { Tick02Icon } from "@hugeicons/core-free-icons";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { cn } from "@/lib/utils";
import { cardSurface } from "./card-art";

/**
 * `doing` moves the lines on the picture; `failed` and `declined` fade it;
 * `done` puts a tick before the detail, and `ready` is something to use.
 */
export type ChatCardState = "ask" | "doing" | "ready" | "done" | "failed" | "declined";

/**
 * One row in the chat for something the AI made or wants to change: a small
 * picture of the thing itself, its name, one line of detail, and the actions
 * at the end (under the name where there is no room). `children` is the whole
 * text, opened under the row to read first.
 */
export function ChatCard({
  art,
  name,
  detail,
  state,
  actions,
  children,
  className,
  ...props
}: Omit<ComponentProps<"div">, "title"> & {
  art: ReactNode;
  name: string;
  detail?: ReactNode;
  state: ChatCardState;
  actions?: ReactNode;
}) {
  const faded = state === "failed" || state === "declined";
  return (
    <div className={cn("@container w-full max-w-xl", className)} {...props}>
      <div data-state={state} className={cardSurface}>
        <div className="grid min-h-19 grid-cols-[auto_minmax(0,1fr)] items-center @md:grid-cols-[auto_minmax(0,1fr)_auto]">
          <span
            className={cn("row-span-2 flex self-stretch @md:row-span-1", faded && "opacity-50")}
          >
            {art}
          </span>
          <span className="flex min-w-0 flex-col gap-0.5 py-4 pe-3.5">
            <span
              title={name}
              className={cn(
                "truncate text-[0.9375rem] leading-snug font-semibold",
                state === "declined" && "font-medium text-muted-foreground",
              )}
            >
              {name}
            </span>
            {detail ? (
              <span
                aria-live="polite"
                className={cn(
                  "flex min-w-0 items-center gap-1.25 text-[0.8125rem] leading-snug text-muted-foreground",
                  state === "failed" && "text-destructive",
                )}
              >
                {state === "done" ? (
                  <Icon icon={Tick02Icon} size={15} className="shrink-0 text-success" />
                ) : null}
                <span className={cn("min-w-0", state === "failed" ? "wrap-anywhere" : "truncate")}>
                  {detail}
                </span>
              </span>
            ) : null}
          </span>
          {actions ? (
            <span className="col-start-2 -mt-1.5 flex flex-row-reverse flex-wrap items-center justify-end gap-1 pe-3.5 pb-3.5 @md:col-start-3 @md:mt-0 @md:flex-row @md:flex-nowrap @md:pb-0">
              {actions}
            </span>
          ) : null}
        </div>
        {children ? <div className="px-1.5 pb-1.5">{children}</div> : null}
      </div>
    </div>
  );
}

/** The buttons of a chat card. `main` is the answer it asks for, `quiet` a way to what was made. */
export function CardButton({
  look,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "variant" | "size"> & {
  look: "main" | "quiet" | "text" | "icon";
}) {
  return (
    <Button
      variant={look === "main" ? "default" : "ghost"}
      size={look === "icon" ? "icon" : "md"}
      className={cn(
        "rounded-[0.6875rem]",
        look === "main" && "px-3.5",
        look === "quiet" &&
          "bg-foreground/9 px-3.5 hover:not-disabled:bg-foreground/15 hover:not-disabled:text-foreground",
        (look === "text" || look === "icon") &&
          "px-3 text-muted-foreground hover:not-disabled:bg-foreground/8 hover:not-disabled:text-foreground aria-expanded:bg-foreground/12 aria-expanded:text-foreground",
        look === "icon" && "px-0",
        className,
      )}
      {...props}
    />
  );
}
