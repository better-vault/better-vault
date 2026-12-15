import type { ComponentType } from "react";
import type { ToolFormProps, ToolViewerProps } from "./shared/form";
import type { StudioToolId } from "./tools";
import { AnatomyForm } from "./tools/anatomy/dialog";
import { AnatomyViewer } from "./tools/anatomy/viewer";
import { ArtifactForm } from "./tools/artifact/dialog";
import { ArtifactViewer } from "./tools/artifact/viewer";
import { CanvasViewer } from "./tools/canvas/viewer";
import { AudioOverviewForm } from "./tools/audio-overview/dialog";
import { AudioOverviewViewer } from "./tools/audio-overview/viewer";
import { DataTableForm } from "./tools/data-table/dialog";
import { DataTableViewer } from "./tools/data-table/viewer";
import { CompareForm } from "./tools/compare/dialog";
import { CompareViewer } from "./tools/compare/viewer";
import { FlashcardsForm } from "./tools/flashcards/dialog";
import { FlashcardsViewer } from "./tools/flashcards/viewer";
import { InfographicForm } from "./tools/infographic/dialog";
import { InfographicViewer } from "./tools/infographic/viewer";
import { MindMapForm } from "./tools/mind-map/dialog";
import { MindMapViewer } from "./tools/mind-map/viewer";
import { QuizForm } from "./tools/quiz/dialog";
import { QuizViewer } from "./tools/quiz/viewer";
import { ReportForm } from "./tools/report/dialog";
import { ReportViewer } from "./tools/report/viewer";
import { SlideDeckForm } from "./tools/slide-deck/dialog";
import { SlideDeckViewer } from "./tools/slide-deck/viewer";
import { WhiteboardViewer } from "./tools/whiteboard/viewer";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface ToolClient {
  /** The tool's own fields in its dialog. Local tools have no dialog. */
  Form?: ComponentType<ToolFormProps<any>>;
  Viewer: ComponentType<ToolViewerProps<any>>;
  /** Whether these options are complete enough to create the output. */
  canCreate?: (options: any) => boolean;
  /** Viewers that run edge to edge, with no page margin or width limit. */
  bleed?: boolean;
  /** Wider dialogs for tools with grids of cards. */
  wide?: boolean;
  /** Viewers that fill the height of the Studio tab. */
  fill?: boolean;
  /**
   * Viewers that fill the whole tab and show the title, downloads and other
   * actions themselves (from `chrome`): the page has no header or back button.
   */
  immersive?: boolean;
  /** Viewers that stay within the tab's height and scroll inside themselves. */
  contained?: boolean;
  /** Viewers kept to a readable width in the middle of the page. */
  measured?: boolean;
  /** The flat colour the whole page is on, header included. */
  ground?: "sky" | "pad";
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** How each available tool looks in the browser: its dialog form and its viewer. */
export const toolClients: Partial<Record<StudioToolId, ToolClient>> = {
  "audio-overview": {
    Form: AudioOverviewForm,
    Viewer: AudioOverviewViewer,
    wide: true,
    // The player and transcript fill the tab, with scrolling inside the transcript.
    contained: true,
    fill: true,
    bleed: true,
    immersive: true,
    // The voices and the speech model are chosen once ElevenLabs has listed them.
    canCreate: (options: { hosts: unknown; speechModel: unknown }) =>
      options.hosts !== null && options.speechModel !== null,
  },
  report: {
    Form: ReportForm,
    Viewer: ReportViewer,
    wide: true,
    // "Create your own" needs a description.
    canCreate: (options: { template: string; instructions: string }) =>
      options.template !== "custom" || options.instructions.trim() !== "",
  },
  flashcards: { Form: FlashcardsForm, Viewer: FlashcardsViewer, ground: "sky" },
  quiz: { Form: QuizForm, Viewer: QuizViewer, ground: "pad" },
  "data-table": { Form: DataTableForm, Viewer: DataTableViewer, contained: true },
  compare: {
    Form: CompareForm,
    Viewer: CompareViewer,
    contained: true,
    wide: true,
    canCreate: (options: { sourceIds: string[] }) =>
      options.sourceIds.length >= 2 && options.sourceIds.length <= 4,
  },
  "mind-map": {
    Form: MindMapForm,
    Viewer: MindMapViewer,
    wide: true,
    fill: true,
    bleed: true,
    immersive: true,
  },
  anatomy: { Form: AnatomyForm, Viewer: AnatomyViewer, fill: true },
  "slide-deck": {
    Form: SlideDeckForm,
    Viewer: SlideDeckViewer,
    wide: true,
    fill: true,
    measured: true,
  },
  infographic: {
    Form: InfographicForm,
    Viewer: InfographicViewer,
    wide: true,
    fill: true,
    measured: true,
    canCreate: (options: { imageModel: unknown }) => options.imageModel !== null,
  },
  artifact: {
    Form: ArtifactForm,
    Viewer: ArtifactViewer,
    wide: true,
    fill: true,
    // "Build your own" needs a description.
    canCreate: (options: { kind: string; instructions: string }) =>
      options.kind !== "custom" || options.instructions.trim() !== "",
  },
  whiteboard: { Viewer: WhiteboardViewer, fill: true, bleed: true, immersive: true },
  canvas: { Viewer: CanvasViewer, fill: true, bleed: true, immersive: true },
};
