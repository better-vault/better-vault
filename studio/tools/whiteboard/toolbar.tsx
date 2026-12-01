import { LockIcon, SquareUnlock01Icon } from "@hugeicons/core-free-icons";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import { ButtonGroup } from "@/components/panelui/button-group";
import { BoardButton } from "./board-button";
import { toolMeta, type BoardTool } from "./tools-meta";
import type { BoardModel } from "./use-board";

const track = "shrink-0 rounded-none! bg-transparent! p-0! max-sm:gap-0! [&>button]:before:hidden";
const toolButton =
  "size-7 sm:size-9 aria-pressed:bg-foreground! aria-pressed:text-background! dark:aria-pressed:bg-foreground!";

const groups: { id: "navigate" | "shapes" | "draw"; tools: BoardTool[] }[] = [
  { id: "navigate", tools: ["hand", "selection"] },
  { id: "shapes", tools: ["rectangle", "diamond", "ellipse", "arrow", "line"] },
  { id: "draw", tools: ["freedraw", "text", "image", "eraser"] },
];

/** The tools, in Panel button tracks: the tool lock, then moving, shapes, and drawing. */
export function Toolbar({
  board,
  onChoose,
}: {
  board: BoardModel;
  onChoose: (tool: BoardTool) => void;
}) {
  const { t } = useTranslation("studio");
  const keys = (tool: BoardTool) =>
    [toolMeta[tool].key.toUpperCase(), toolMeta[tool].digit]
      .filter(Boolean)
      .join(` ${t("whiteboard.or")} `);

  return (
    <ButtonGroup
      aria-label={t("whiteboard.toolbar")}
      className="pointer-events-auto max-w-full gap-2 rounded-2xl border bg-card p-1 shadow-lg max-sm:gap-1! max-sm:overflow-x-auto"
    >
      <ButtonGroup aria-label={t("whiteboard.toolLock")} className={track}>
        <BoardButton
          label={t("whiteboard.toolLock")}
          hint={t("whiteboard.keyHint", { tool: t("whiteboard.toolLock"), keys: "Q" })}
          className={toolButton}
          pressed={board.toolLocked}
          onClick={() => board.setToolLocked((locked) => !locked)}
        >
          <Icon icon={board.toolLocked ? LockIcon : SquareUnlock01Icon} size={17} />
        </BoardButton>
      </ButtonGroup>
      {groups.map((group) => (
        <ButtonGroup
          key={group.id}
          aria-label={t(`whiteboard.groups.${group.id}`)}
          className={`${track} border-s border-border ps-1! sm:ps-1.5!`}
        >
          {group.tools.map((tool) => (
            <BoardButton
              key={tool}
              label={t(`whiteboard.tools.${tool}`)}
              hint={t("whiteboard.keyHint", {
                tool: t(`whiteboard.tools.${tool}`),
                keys: keys(tool),
              })}
              className={toolButton}
              pressed={board.tool === tool}
              onClick={() => onChoose(tool)}
            >
              <Icon icon={toolMeta[tool].icon} size={17} />
              {toolMeta[tool].digit ? (
                <span
                  aria-hidden
                  className="pointer-events-none absolute end-0.5 bottom-0 text-[0.5625rem] leading-none text-muted-foreground/70 tabular-nums"
                >
                  {toolMeta[tool].digit}
                </span>
              ) : null}
            </BoardButton>
          ))}
        </ButtonGroup>
      ))}
    </ButtonGroup>
  );
}
