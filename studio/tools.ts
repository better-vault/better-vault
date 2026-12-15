import {
  AudioWave01Icon,
  Cards01Icon,
  ChartBarBigIcon,
  CubeIcon,
  HelpSquareIcon,
  HierarchySquare02Icon,
  News01Icon,
  Presentation01Icon,
  GridTableIcon,
  WhiteboardIcon,
  WebDesign01Icon,
  DashboardSquare02Icon,
  Note01Icon,
  ArrowDataTransferHorizontalIcon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";

/** Every Studio tool, in the order they appear in the Studio sheet (two per row). */
export const studioToolIds = [
  "audio-overview",
  "report",
  "flashcards",
  "quiz",
  "mind-map",
  "data-table",
  "compare",
  "anatomy",
  "slide-deck",
  "infographic",
  "artifact",
  "whiteboard",
  "canvas",
  "notes",
] as const;

export type StudioToolId = (typeof studioToolIds)[number];

export interface StudioToolMeta {
  id: StudioToolId;
  icon: IconSvgElement;
  /** Text colour for the icon: a theme token from Panel's chart ramp. */
  tint: string;
  /** Usable in this version. Others are shown as coming soon. */
  available: boolean;
  /** Not in NotebookLM: marked "New". */
  isNew?: boolean;
}

export const studioTools: Record<StudioToolId, StudioToolMeta> = {
  "audio-overview": {
    id: "audio-overview",
    icon: AudioWave01Icon,
    tint: "text-chart-3",
    available: true,
  },
  report: { id: "report", icon: News01Icon, tint: "text-chart-2", available: true },
  flashcards: { id: "flashcards", icon: Cards01Icon, tint: "text-chart-4", available: true },
  quiz: { id: "quiz", icon: HelpSquareIcon, tint: "text-chart-3", available: true },
  "mind-map": {
    id: "mind-map",
    icon: HierarchySquare02Icon,
    tint: "text-chart-5",
    available: true,
  },
  "data-table": { id: "data-table", icon: GridTableIcon, tint: "text-chart-2", available: true },
  compare: {
    id: "compare",
    icon: ArrowDataTransferHorizontalIcon,
    tint: "text-chart-4",
    available: true,
    isNew: true,
  },
  anatomy: { id: "anatomy", icon: CubeIcon, tint: "text-chart-3", available: true, isNew: true },
  "slide-deck": {
    id: "slide-deck",
    icon: Presentation01Icon,
    tint: "text-chart-4",
    available: true,
  },
  infographic: { id: "infographic", icon: ChartBarBigIcon, tint: "text-chart-5", available: true },
  artifact: {
    id: "artifact",
    icon: WebDesign01Icon,
    tint: "text-chart-3",
    available: true,
    isNew: true,
  },
  whiteboard: {
    id: "whiteboard",
    icon: WhiteboardIcon,
    tint: "text-chart-1",
    available: true,
    isNew: true,
  },
  canvas: {
    id: "canvas",
    icon: DashboardSquare02Icon,
    tint: "text-chart-5",
    available: true,
    isNew: true,
  },
  notes: { id: "notes", icon: Note01Icon, tint: "text-chart-2", available: true, isNew: true },
};

export function isStudioToolId(value: unknown): value is StudioToolId {
  return typeof value === "string" && (studioToolIds as readonly string[]).includes(value);
}
