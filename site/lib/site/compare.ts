import type { Artwork } from "./art";
import type { FaqItem } from "@/components/site/faq";

/**
 * The pages that answer "is there an open-source NotebookLM?" and the searches
 * next to it. Say only what is true of both sides today, including where the
 * other one is the better choice, and date what was checked.
 */
export interface ComparePageCopy {
  path: string;
  /** The page's whole <title>, under 60 characters. */
  metaTitle: string;
  /** 120 to 160 characters. */
  metaDescription: string;
  title: string;
  description: string;
  art: { name: Artwork; alt: string };
  /** The question answered in two short paragraphs. */
  answer: readonly [string, string];
  table: {
    title: string;
    columns: readonly [string, string];
    rows: readonly (readonly [string, string, string])[];
    /** What was compared, and where to read more. */
    note: string;
    link: { label: string; href: string };
  };
  choose: readonly [
    { title: string; items: readonly string[] },
    { title: string; items: readonly string[] },
  ];
  steps: { title: string; items: readonly (readonly [string, string])[] };
  faq: readonly FaqItem[];
}

const moveOver = [
  ["Download the app", "For macOS, Windows and Linux, or run it from source in a browser."],
  ["Connect a model", "Paste a key, sign in with ChatGPT in the desktop app, or point it at Ollama for no cost at all."],
] as const;

export const notebooklmAlternative: ComparePageCopy = {
  path: "/notebooklm-alternative",
  metaTitle: "Open-source NotebookLM alternative · better-vault",
  metaDescription:
    "better-vault is a free, open-source NotebookLM alternative. Ask your PDFs and notes with cited answers, on Claude, GPT, Gemini or a model on your own computer.",
  title: "The open-source NotebookLM alternative",
  description:
    "Ask your PDFs, notes and web pages anything and see the passage behind every answer. Run it on Claude, GPT, Gemini or a model on your own computer.",
  art: { name: "nib-reading", alt: "Nib, a blue bird, reading a book" },
  answer: [
    "better-vault is a free, MIT-licensed app that does what NotebookLM does with your sources: cited chat, audio overviews, flashcards, quizzes, mind maps and slides.",
    "Two things differ. You pick the AI model, and your notebooks stay on your device, not on Google's servers.",
  ],
  table: {
    title: "Side by side",
    columns: ["better-vault", "NotebookLM"],
    rows: [
      ["License", "Open source, MIT", "Proprietary"],
      ["AI models", "Claude, GPT, Gemini, local models and more", "Gemini"],
      ["Works offline", "With Ollama or LM Studio", "No"],
      ["Where notebooks live", "On your device", "Google's servers"],
      ["Account", "Not needed", "Google account"],
      ["Price", "Free, you pay your AI provider", "Free with limits, paid plans"],
      ["Cited answers", "Yes", "Yes"],
      ["Notes with links and a graph", "Yes", "No"],
      ["Video overviews", "No", "Yes"],
      ["Shared notebooks", "No, backup files only", "Yes"],
    ],
    note: "Google renamed NotebookLM to Gemini Notebook in 2026.",
    link: { label: "Read the full comparison", href: "/docs/comparison" },
  },
  choose: [
    {
      title: "Pick better-vault if",
      items: [
        "you want notebooks kept on your own computer",
        "you already pay for Claude, ChatGPT or another model",
        "you want your agents to read and write the same notes",
      ],
    },
    {
      title: "Stay with NotebookLM if",
      items: [
        "you need video overviews",
        "you share live notebooks with other people",
        "you don't want to set up a key or a local model",
      ],
    },
  ],
  steps: {
    title: "Move over in three steps",
    items: [
      ...moveOver,
      ["Add the same sources", "Drop in the PDFs, Word files and links you gave NotebookLM. The files stay on your device."],
    ],
  },
  faq: [
    {
      question: "Is there an open-source version of NotebookLM?",
      answer:
        "Google has not released one. better-vault is a separate, MIT-licensed app that covers the same work and lets you change the code.",
    },
    {
      question: "Can I run it without the internet?",
      answer:
        "Yes. With a local model in Ollama or LM Studio, chat, flashcards and reports work offline.",
    },
    {
      question: "Can I import my NotebookLM notebooks?",
      answer:
        "Not directly. Add the original files and links again, and better-vault reads them on your device.",
    },
  ],
};

export const localNotebooklm: ComparePageCopy = {
  path: "/local-notebooklm",
  metaTitle: "Local NotebookLM alternative with Ollama · better-vault",
  metaDescription:
    "NotebookLM can't run on your computer. better-vault can: ask your documents questions offline through Ollama or LM Studio, with cited answers and no account.",
  title: "A NotebookLM alternative that runs locally",
  description:
    "Ask your documents questions with a model on your own computer, through Ollama or LM Studio. No key, no account, no upload.",
  art: { name: "nib-guarding-key", alt: "Nib guarding a golden key" },
  answer: [
    "NotebookLM runs only on Google's servers, so there is no local version of it. better-vault is an open-source app that does the same kind of work with a model on your own computer.",
    "Your files are read and stored on your device. With a local model, the questions and the answers stay there too.",
  ],
  table: {
    title: "What works offline",
    columns: ["With a local model", "What it needs"],
    rows: [
      ["Chat with cited answers", "Yes", "A chat model"],
      ["Reports, flashcards, quizzes", "Yes", "A model that follows JSON schemas well"],
      ["Mind maps, data tables, slides", "Yes", "The same model"],
      ["Notes, graph and whiteboard", "Yes", "No model at all"],
      ["PDF, Word, Excel, PowerPoint, EPUB", "Yes", "Nothing, they are read on your device"],
      ["Web pages and YouTube", "Once added", "The internet, to fetch them the first time"],
      ["Audio Overviews", "No", "An ElevenLabs key for the voices"],
      ["Infographics", "No", "An OpenAI or Google image model"],
      ["Web search in chat", "No", "A provider with its own web search"],
    ],
    note: "You choose the model for each question, so one notebook can use both.",
    link: { label: "See every provider", href: "/docs/providers" },
  },
  choose: [
    {
      title: "Go local if",
      items: [
        "your documents may not leave your computer",
        "you work where there is no connection",
        "you don't want to pay for each question",
      ],
    },
    {
      title: "Use a cloud model if",
      items: [
        "your computer is short on memory",
        "you ask long questions across many sources",
        "you want Audio Overviews or infographics",
      ],
    },
  ],
  steps: {
    title: "Set it up in three steps",
    items: [
      ["Install Ollama or LM Studio", "Then download a model in it. Both are free and run on macOS, Windows and Linux."],
      ["Download better-vault", "The desktop app is one file to install. There is no server or container to set up."],
      ["Turn the model on", "Open Settings, AI providers, and switch on Ollama or LM Studio. Pick the model where you type."],
    ],
  },
  faq: [
    {
      question: "Can NotebookLM run locally?",
      answer: "No. Google runs it on its own servers with Gemini, and it needs a Google account and a connection.",
    },
    {
      question: "Which local model should I use?",
      answer:
        "Any recent chat model that fits your computer. Larger ones keep closer to your sources, and quizzes and flashcards need one that follows JSON schemas well.",
    },
    {
      question: "Do I need an embedding model or Docker?",
      answer: "Neither. better-vault finds passages in your sources by itself, and the desktop app installs like any other.",
    },
  ],
};

export const vsOpenNotebook: ComparePageCopy = {
  path: "/vs/open-notebook",
  metaTitle: "better-vault vs Open Notebook: which one fits you",
  metaDescription:
    "Two open-source NotebookLM alternatives compared: how you install them, the AI models they run, what they make from your sources, and when each one fits better.",
  title: "better-vault vs Open Notebook",
  description:
    "Two free, open-source answers to NotebookLM. One is an app on your computer, the other a server you run. Here is which fits you.",
  art: { name: "nib-thinking", alt: "Nib thinking, a wing under its beak" },
  answer: [
    "Both are MIT-licensed, keep your documents with you and let you choose the AI model. Open Notebook is a server you run with Docker, strong on podcasts, recordings and automation through its REST API.",
    "better-vault is a desktop app. It makes more kinds of study material, and adds linked notes and bots.",
  ],
  table: {
    title: "Side by side",
    columns: ["better-vault", "Open Notebook"],
    rows: [
      ["License", "Open source, MIT", "Open source, MIT"],
      ["How you install it", "Desktop app, or from source", "Docker Compose, or from source"],
      ["Where notebooks live", "A file on your computer, or your browser", "A SurrealDB database on your server"],
      ["AI models", "Claude, GPT, Gemini, Ollama and more", "20+ providers, Ollama too"],
      ["Embedding model", "Not needed", "Part of the setup"],
      ["Cited answers", "Yes", "Yes"],
      ["Audio", "Two hosts or one narrator", "Podcasts with 1 to 4 speakers"],
      ["Flashcards, quizzes, mind maps, slides", "Yes", "No"],
      ["Notes with links and a graph", "Yes", "Notes, without a graph"],
      ["Audio and video files as sources", "No", "Yes"],
      ["REST API", "No, an MCP server for agents", "Yes"],
      ["Interface languages", "English and Arabic", "19"],
    ],
    note: "Checked on December 27, 2026, against Open Notebook 1.16.",
    link: { label: "Open Notebook on GitHub", href: "https://github.com/lfnovo/open-notebook" },
  },
  choose: [
    {
      title: "Pick better-vault if",
      items: [
        "you want an app to install, not a server to run",
        "you study with flashcards, quizzes and mind maps",
        "you want linked notes your agents can write to",
      ],
    },
    {
      title: "Pick Open Notebook if",
      items: [
        "you want it on a server you reach from anywhere",
        "you need a REST API or your own transformations",
        "you use recordings, or make podcasts with a cast",
      ],
    },
  ],
  steps: {
    title: "Try it in three steps",
    items: [
      ...moveOver,
      ["Add the same sources", "Drop in the documents and links you use in Open Notebook. The two can run side by side."],
    ],
  },
  faq: [
    {
      question: "Is better-vault a fork of Open Notebook?",
      answer: "No. They are separate projects with separate code, and both are open source under the MIT license.",
    },
    {
      question: "Which one is easier to install?",
      answer:
        "better-vault, if you want it on one computer: it is a desktop app. Open Notebook runs in Docker, which suits a home server better.",
    },
    {
      question: "Do both work with local models?",
      answer: "Yes, both work with Ollama and LM Studio. Open Notebook also asks for an embedding model.",
    },
  ],
};

export const comparePages = [notebooklmAlternative, localNotebooklm, vsOpenNotebook] as const;
