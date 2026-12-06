import {
  Calendar03Icon,
  Clock01Icon,
  FileAddIcon,
  File01Icon,
  Link01Icon,
  Note01Icon,
  YoutubeIcon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { AutomationTrigger } from "@/lib/db/types";
import { studioTools, type StudioToolId } from "@/studio/tools";

/** The icon for what starts an automation. */
export function triggerIcon(trigger: AutomationTrigger): IconSvgElement {
  if (trigger.kind === "schedule") return Clock01Icon;
  if (trigger.kind === "calendar") return Calendar03Icon;
  return trigger.sources === "pdf"
    ? File01Icon
    : trigger.sources === "link"
      ? Link01Icon
      : trigger.sources === "video"
        ? YoutubeIcon
        : FileAddIcon;
}

/** The icon for what an automation makes. */
export function toolIcon(tool: StudioToolId, asNote?: boolean): IconSvgElement {
  return asNote ? Note01Icon : studioTools[tool].icon;
}
