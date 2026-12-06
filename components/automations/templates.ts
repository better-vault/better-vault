import {
  Calendar03Icon,
  Cards01Icon,
  Clock01Icon,
  File01Icon,
  FileAddIcon,
  HeadphonesIcon,
  HelpSquareIcon,
  HierarchySquare02Icon,
  Link01Icon,
  Note01Icon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { NewAutomation } from "@/lib/db/automations";
import { toolDefinitions } from "@/studio/definitions";

/** A ready-made automation on the Automations page; choosing it opens the dialog filled in. */
export interface AutomationTemplate {
  id:
    "readLater" | "morningListen" | "pdfMindMap" | "examQuiz" | "weeklyDigest" | "sourceFlashcards";
  group: "study" | "reading" | "notes";
  /** What starts it and what it makes, as a pair of icons. */
  icons: [IconSvgElement, IconSvgElement];
  automation: Omit<NewAutomation, "name">;
}

const defaults = (tool: keyof typeof toolDefinitions) => toolDefinitions[tool]?.defaults;

export const automationTemplates: AutomationTemplate[] = [
  {
    id: "readLater",
    group: "reading",
    icons: [Link01Icon, Note01Icon],
    automation: {
      trigger: { kind: "source", sources: "link" },
      tool: "report",
      options: { template: "briefing", instructions: "", length: "short" },
      asNote: true,
      focus: "",
      notebooks: [],
      scope: "new",
      askFirst: false,
    },
  },
  {
    id: "morningListen",
    group: "reading",
    icons: [Clock01Icon, HeadphonesIcon],
    automation: {
      trigger: { kind: "schedule", days: [], time: "07:30" },
      tool: "audio-overview",
      options: { ...(defaults("audio-overview") as object), length: "short" },
      focus: "",
      notebooks: [],
      scope: "new",
      askFirst: false,
    },
  },
  {
    id: "pdfMindMap",
    group: "study",
    icons: [File01Icon, HierarchySquare02Icon],
    automation: {
      trigger: { kind: "source", sources: "pdf" },
      tool: "mind-map",
      options: defaults("mind-map"),
      focus: "",
      notebooks: [],
      scope: "new",
      askFirst: false,
    },
  },
  {
    id: "examQuiz",
    group: "study",
    icons: [Calendar03Icon, HelpSquareIcon],
    automation: {
      trigger: { kind: "calendar", daysBefore: 2, match: "exam" },
      tool: "quiz",
      options: defaults("quiz"),
      focus: "",
      notebooks: [],
      scope: "all",
      askFirst: false,
    },
  },
  {
    id: "weeklyDigest",
    group: "notes",
    icons: [Clock01Icon, Note01Icon],
    automation: {
      trigger: { kind: "schedule", days: [1], time: "08:00" },
      tool: "report",
      options: { template: "briefing", instructions: "", length: "short" },
      asNote: true,
      focus: "",
      notebooks: [],
      scope: "new",
      askFirst: false,
    },
  },
  {
    id: "sourceFlashcards",
    group: "study",
    icons: [FileAddIcon, Cards01Icon],
    automation: {
      trigger: { kind: "source", sources: "any" },
      tool: "flashcards",
      options: defaults("flashcards"),
      focus: "",
      notebooks: [],
      scope: "new",
      askFirst: false,
    },
  },
];
