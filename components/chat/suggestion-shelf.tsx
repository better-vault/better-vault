import {
  ArrowUp02Icon,
  LeftToRightListBulletIcon,
  TaskDaily01Icon,
  TextFontIcon,
} from "@hugeicons/core-free-icons";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

const suggestions = [
  ["summary", LeftToRightListBulletIcon],
  ["terms", TextFontIcon],
  ["plan", TaskDaily01Icon],
] as const;

/**
 * Three questions to start a chat with, on a shelf tucked behind the prompt's
 * top edge, as `Prompt.Context` is tucked under its foot. It folds away once
 * a question is asked.
 */
export function SuggestionShelf({ open, onAsk }: { open: boolean; onAsk: (text: string) => void }) {
  const { t } = useTranslation("chat");
  return (
    <div
      className={cn(
        "mx-4 grid transition-[grid-template-rows,margin,opacity] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
        open ? "-mb-5.5 grid-rows-[1fr] opacity-100" : "mb-0 grid-rows-[0fr] opacity-0",
      )}
    >
      <div inert={!open} className="min-h-0 overflow-hidden">
        <ul
          aria-label={t("empty.suggestions.label")}
          className="grid gap-1 rounded-t-[1.125rem] border bg-muted p-1.25 pb-6.75 sm:grid-cols-3"
        >
          {suggestions.map(([key, icon]) => {
            const text = t(`empty.suggestions.${key}`);
            return (
              <li key={key} className="min-w-0">
                <button
                  type="button"
                  title={text}
                  onClick={() => onAsk(text)}
                  className="group flex h-10 w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 text-start text-sm font-medium text-foreground/80 transition-colors outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Icon icon={icon} size={16} className="shrink-0 text-muted-foreground" />
                  <span className="min-w-0 truncate">{text}</span>
                  <Icon
                    icon={ArrowUp02Icon}
                    size={16}
                    className="ms-auto shrink-0 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
