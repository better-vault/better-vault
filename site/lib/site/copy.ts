export const landing = {
  hero: {
    title: ["A shared brain", "for you and your agents"],
    description: "Turn your documents into knowledge, connect your ideas, and give your AI agents a memory that lasts. All on your own device.",
    tagline: "Open-source NotebookLM alternative",
  },
  memory: {
    title: "You and your agents, one memory",
    description: "You add what you know. Agents read it, use it and write back what they learn. Nobody starts from a blank page.",
    inputs: ["PDF, Word, Excel, EPUB", "Web pages, YouTube", "Notes with [[links]]", "Skills, as SKILL.md"],
    agents: [
      ["Claude Code", "read_note"],
      ["Cursor", "search_sources"],
      ["Codex", "write_note"],
      ["Your own bots", "list_events"],
    ],
  },
  features: {
    answer: ["Answers with the passage attached", "Hover a number to read the exact lines it came from."],
    links: ["Link anything", "Type [[ to reach a note, a notebook or a source."],
    graph: ["See how it connects", "The graph draws itself from your links."],
    audio: ["Listen to your sources", "Two hosts or one narrator, with every line cited."],
    studio: ["Ten ways to show what you know", "Made from the sources you pick."],
    whiteboard: ["Think out loud", "Draw on the whiteboard, or ask AI to sketch it."],
    agents: ["Agents that remember yesterday", "An MCP server on your own computer. Agents share your notes and skills, and you decide what they may change."],
  },
  plugins: {
    title: "Make it yours",
    description: "Install plugins from the gallery, or have an agent build one for you. Each runs in a sandbox and uses only what you allow.",
    kinds: [
      { title: "Studio tools", body: "Tools of your own beside Reports and Flashcards.", href: "/docs/plugins/studio-tools", art: "scene-plugin-piano", alt: "Piano coach plugin showing a keyboard" },
      { title: "Mods", body: "Reshape how the app looks and works.", href: "/docs/plugins", art: "scene-plugin-terminal", alt: "Vault with the Terminal mod" },
      { title: "Themes", body: "Recolour the whole app in light and dark.", href: "/docs/plugins/themes", art: "scene-plugin-paper", alt: "Vault with the Paper theme" },
    ],
  },
  privacy: {
    title: "Nobody else gets the key",
    description: "Notebooks stay on your device. Your API keys go to the provider you picked and nowhere else. The code is MIT, so you can check.",
    rows: [
      ["Notebooks", "A file on your computer"],
      ["API keys", "On this device, never logged"],
      ["Account", "Not needed"],
      ["Offline", "With Ollama or LM Studio"],
    ],
  },
  models: "Bring whichever model you like",
  comparison: {
    title: "The open-source NotebookLM alternative",
    description: "NotebookLM runs only on Gemini and keeps notebooks on Google's servers.",
    rows: [
      ["Open source", "MIT", "No"],
      ["Choose your model", "Cloud or local", "Gemini"],
      ["Data on your device", "Yes", "No"],
      ["Linked notes and graph", "Yes", "No"],
      ["Bots and plugins", "Yes", "No"],
      ["Cited answers", "Yes", "Yes"],
      ["Video overviews", "No", "Yes"],
    ],
  },
} as const;

export const faq = [
  {
    question: "Is better-vault free?",
    answer: "Yes. It is MIT-licensed and free to use and host. You pay your AI provider for what you use with your own API key, or nothing at all with a local model.",
  },
  { question: "Where is my data stored?", answer: "On your device." },
  { question: "Does it work with local models?", answer: "Yes, with Ollama or LM Studio." },
  { question: "Is there a desktop app?", answer: "Yes, for macOS, Windows and Linux." },
];
