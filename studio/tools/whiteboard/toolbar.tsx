import { LockIcon, SquareUnlock01Icon } from "@hugeicons/core-free-icons";
import { Fragment, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import { Toolbar as PanelToolbar } from "@/components/panelui/toolbar";
import { toolMeta, type BoardTool } from "./tools-meta";
import type { BoardModel } from "./use-board";

const groups: { id: "navigate" | "shapes" | "draw"; tools: BoardTool[] }[] = [
  { id: "navigate", tools: ["hand", "selection"] },
  { id: "shapes", tools: ["rectangle", "diamond", "ellipse", "arrow", "line"] },
  { id: "draw", tools: ["freedraw", "text", "image", "eraser"] },
];

/**
 * The tools on Panel's toolbar, which its grip moves about the board: the tool
 * lock, then moving, shapes, and drawing. The board answers the keys itself;
 * here they are only shown.
 */
export function Toolbar({
  board,
  bounds,
  onChoose,
}: {
  board: BoardModel;
  /** What the toolbar is moved within. */
  bounds: RefObject<HTMLElement | null>;
  onChoose: (tool: BoardTool) => void;
}) {
  const { t } = useTranslation("studio");
  return (
    <PanelToolbar
      shape="pill"
      tooltipSide="top"
      aria-label={t("whiteboard.toolbar")}
      className="pointer-events-auto max-w-full max-sm:ms-0! max-sm:gap-0 max-sm:px-1.5! max-sm:[--toolbar-grip:0rem]! max-sm:[--toolbar-icon:16px]! max-sm:[--toolbar-item:28px]! max-sm:[&_[data-slot=toolbar-group]]:gap-0"
    >
      <PanelToolbar.Handle
        label={t("whiteboard.moveToolbar")}
        bounds={bounds}
        className="max-sm:hidden"
      />
      <PanelToolbar.Toggle
        label={t("whiteboard.toolLock")}
        shortcut="Q"
        pressed={board.toolLocked}
        onPressedChange={() => board.setToolLocked((locked) => !locked)}
      >
        <Icon icon={board.toolLocked ? LockIcon : SquareUnlock01Icon} />
      </PanelToolbar.Toggle>
      <PanelToolbar.Separator variant="dashed" className="max-sm:hidden" />
      <PanelToolbar.Group
        tone="info"
        value={board.tool}
        aria-label={t("whiteboard.toolbar")}
        onValueChange={(tool) => onChoose(tool as BoardTool)}
      >
        {groups.map((group, at) => (
          <Fragment key={group.id}>
            {at > 0 ? <PanelToolbar.Separator variant="dashed" className="max-sm:hidden" /> : null}
            {group.tools.map((tool) => (
              <PanelToolbar.Tool
                key={tool}
                value={tool}
                label={t(`whiteboard.tools.${tool}`)}
                shortcut={[toolMeta[tool].key.toUpperCase(), toolMeta[tool].digit]
                  .filter(Boolean)
                  .join(" · ")}
                // The tool in use, pressed again, still answers: the image tool opens its picker.
                onClick={() => board.tool === tool && onChoose(tool)}
              >
                <Icon icon={toolMeta[tool].icon} />
              </PanelToolbar.Tool>
            ))}
          </Fragment>
        ))}
      </PanelToolbar.Group>
    </PanelToolbar>
  );
}
