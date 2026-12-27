# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.15.0] - 2026-12-27

### Added

- **Vercel AI Gateway** is a new AI provider: one key for hundreds of models from many makers, listed with their real context windows. Add it in Settings → AI providers.
- **Back**, in blue at the top of the notebook's menu, returns to the page you came from and names it: your vault, your notes or another notebook.

### Changed

- A new chat starts with three suggested questions instead of four, on a shelf on top of the prompt, so the page keeps its room and the questions sit where you write.
- The sources behind an answer are cards under it instead of a folded list. Each looks like what it is (a page, slides, a web page, a video) with the passage used marked in blue, and carries the same numbers as the answer: point at a card and its numbers light up in the text, and the other way round.
- A file the AI makes is one row in the chat: a sheet of paper with the format's badge, whose lines fill in while it is written, then **Make it** or **Not now**, and **Download** once it is saved.
- When a bot wants to change something, its card shows the thing itself: a note, new lines on a note, a day of the calendar, the bot as it will look, or skills. The button says what happens (**Save note**, **Add event**), the eye opens the whole text to read first, several changes of one kind take one answer, and a finished card opens what was made. What a bot read is one quiet line that opens to the list.
- The sidebar is calmer: one row for each page, the vaults as plain rows under them with **New vault** beside their title, and your profile at the foot, which opens Settings. A vault you choose shows its pinned notebooks, and the whole sidebar folds to a column of icons.
- The page beside the sidebar is a panel with rounded corners and a soft edge, on every page of the vault, and Home's toolbar has round buttons and no line above the path at the bottom.
- Website: pages that answer what people search for, [the open-source NotebookLM alternative](https://www.better-vault.dev/notebooklm-alternative), running it locally and better-vault next to Open Notebook, a comparison with NotebookLM brought up to date, and titles that say what each page is about.
- When an answer fails, the chat shows Nib, what went wrong and Try again on the page itself, without a box round them.

### Fixed

- After one of several changes a bot asked for is answered, the bot shows that it waits for the others instead of looking busy.

## [0.14.0] - 2026-12-15

### Added

- Artifacts, a new Studio tool: your model builds an interactive page from your sources, an explorable explainer, a simulator or a practice activity, or one you describe. It runs in a sandbox with no internet and no access to your data, follows the light or dark theme, lists the passages it cites, and downloads as a single HTML file.
- Reports have two new formats: **FAQ**, the questions a newcomer would ask answered from your sources, and **Timeline**, the events in order with their dates, phases and turning points.
- Choose the language of answers and outputs in Settings → Language, apart from the interface language. Chat answers, bots and automations are written in it, and every Studio tool starts with it.
- Source compare, a new Studio tool: pick two to four sources and get a cited table of what each says on every topic, marked as agreeing, differing, conflicting or covered by only one. Downloads as CSV or Markdown.
- Choose the model for each Studio output in its dialog, instead of always using the one picked in the prompt bar.
- Arabic: the whole interface in Arabic, right to left, with every plural form Arabic uses. Thanks to [@assemsabry](https://github.com/assemsabry) ([#3](https://github.com/better-vault/better-vault/pull/3)).

### Changed

- `npm run i18n:check` checks each language's own plural forms and fails on a value left in English, so every language stays complete.
- Settings → Language chooses the interface language from a select, like the language of answers below it.

### Fixed

- In right-to-left languages, side sheets slide in from their own edge instead of jumping across the screen.
- In a right-to-left interface, generated English text in Compare and Artifacts keeps its own direction, so punctuation and citations sit where they belong.
- Nib's moving pictures, in the app and on the website, no longer flash a faint dashed line beside them while they move.

## [0.13.0] - 2026-12-06

### Added

- Automations: things better-vault makes on its own while it is open. Describe one in a sentence ("every Sunday, quiz me on what I added this week") and check it before it turns on, or start from a template. It runs on a schedule, when a source is added, or days before a calendar entry such as an exam, and makes a quiz, flashcards, an Audio Overview, a digest note or any other Studio output, with your own keys. Each one's sheet has Run now, its runs and, when it asks first, runs waiting for your OK.
- The command menu (⌘K) does more: make a quiz, flashcards or an Audio Overview in the notebook you are in, switch model, turn the web on or off, open Automations, and press Tab to ask your whole vault a question, with citations, then save the answer as a note or carry it on as a chat.
- The empty vault shows its shortcuts in its buttons (N for a new notebook, I to import files) and three ways to start: paste a link, drop a PDF, or connect an agent.
- MCP: an Automations area, so agents can list automations, add ones that arrive paused, pause, resume and delete them, with its own switch in Settings → MCP.
- YouTube sources follow along: while the video plays in the reader, the phrase being spoken is marked in the transcript and kept in view. Scrolling yourself pauses that until you press **Follow along** or a time, and pressing a time now jumps the playing video there instead of reloading it.

### Changed

- The video in a YouTube source's reader is smaller and centred, with rounder corners, so more of the transcript fits beside it.
- The selected row in the vault sidebar is a solid pill instead of a card with a line at its edge.

### Fixed

- Settings → MCP says the server is running as soon as it is, instead of "Off" until the sheet is opened again.

## [0.12.0] - 2026-12-01

### Added

- A new first run: one night in five animated pixel scenes, from the vault at evening to dawn. Write your name on the sign, choose who answers (Better Vault AI, your own key, or a model on this computer), and drop a first source, or use the sample, which opens on a cited answer before any model is set up.
- Nib, the better-vault character, keeps you company in Flashcards, Quiz and wherever there is nothing yet.
- Data table: sort by any column, find rows, read it as cards or a chart, see totals, and open a row to ask about it in the chat.
- The update alert: what is new, the download's size and progress, and a parcel that lands as it downloads.
- Mistral, xAI (Grok), Perplexity, Qwen, MiniMax, NVIDIA (Nemotron) and Hugging Face (Llama and other open models) as AI providers, with Web mode for Grok and Perplexity. Settings → AI providers has a search field and shows the ones in use first.
- Bots have a new character: a seated robot that thinks, waves and cheers, in every colour, hat, face and neck item it had. Bots you made keep their look.
- Notes show who wrote them: a note made by a bot or by an agent over MCP says so beside its title, in the list and in the graph, and `read_note` tells agents too.
- Notes: frontmatter is drawn as a properties line while you edit; click it to edit the YAML.
- Audio Overviews: the hosts sit at the microphones, and the one speaking moves with the recording's sound.
- Whiteboard: Nib writes and draws Ask AI's answers with a brush, and greets you on an empty board.
- Anatomy names the parts to watch in each step, beside the figure.
- Mind map: every main branch keeps its own colour, closed branches show how many topics they hold, and small maps open whole.
- Website: screenshots of the app in the docs, in light and dark, and a Plugins section on the home page.
- Website: a new design, with the animated pixel scenes, Nib, and pages for Plugins, Pricing and Download.
- Website: the home page shows the Studio, links every Studio tool and the main docs pages, and docs pages tell search engines when they last changed.

### Changed

- The vault's home starts with what you worked on last, a chat, a note and a Studio result, each with a small picture of its page, and Notes, the graph and the sidebar have a new layout.
- Places that are empty, waiting or wrong (Chat, Sources, Studio, Skills, Calendar, search, errors) show Nib and what to do next.
- The Subscription sheet shows what is left of the month's credits first.
- Nib moves as one sharp picture drawn with WebGL instead of an animated image.
- The model picker holds the model's effort and how much of its context the chat uses, in the chat and with bots.
- The whiteboard's tools, zoom and undo, and the formatting bar in notes and skills are on Panel's new toolbar; the whiteboard's can be moved.
- Report, Flashcards, Quiz, Mind map, Data table and Anatomy have new pages that use the whole tab, with one header.
- Quiz results list the questions you missed with their answers.

### Fixed

- The New bot dialog fits a phone's screen.
- The empty week's hint in the calendar can be closed, and the subscription sheet's close button stays visible in dark mode.
- A page that fails to load the first time shows the error page instead of a blank one.
- Website: moving between pages no longer puts a page's content under the navigation bar.
- Website: every docs page's Markdown (`/llms.mdx/…`, "Copy Markdown" and what agents read) answered with a server error.
- Website: the Studio walkthrough on the home page fits phone screens instead of being cut off.
- Website: the home page's FAQ and llms.txt no longer say there are no Audio Overviews or that the app is built with Next.js.

## [0.11.0] - 2026-11-24

### Added

- Whiteboard **Ask AI**: from the board's menu, ask in one line or by voice, and the answer is written and drawn on the board by hand behind a pen: headings, text, lists, steps, tables, formulas, notes, flows and small drawings, in the hand font (Aref Ruqaa for Arabic). It ends as one group and one undo step.
- Chat and bots can make files (PDF, Word, Excel, PowerPoint, CSV, Markdown, HTML, text and JSON) after your OK, and keep them in the vault.
- Vaults hold loose files beside folders and notebooks, shown as a sheet of paper you can download, rename, move and delete. MCP gains `list_files` and `read_file`.
- Notes: a Notion-style block handle. Hover a block for + (a block menu with a filter and previews) and ⋮⋮ (duplicate, copy, move, delete, turn into, and drag to move); `/` on an empty line opens the same menu.
- Plugins can add Studio tools of their own, mods (CSS that reshapes the whole app), use your AI model (`use:ai`) and keep their own data. Settings → Plugins has Installed and Browse tabs with search, and a dialog for each plugin with a third-party warning; installing always confirms first, and uninstalling puts the app back as it was.
- The plugin directory, [better-vault-plugins](https://github.com/better-vault/better-vault-plugins), with Piano coach, Terminal, Paper and Notebook stats. The app and better-vault.dev/plugins list a reviewed plugin as soon as it is merged.
- Vault script (beta) in Settings → MCP: agents run one sandboxed script instead of many tool calls, which saves tokens.
- Appearance: upload a font for the whole app, and remove it again; choose the character shown beside the chat's finished answers.
- Bots: sixteen new accessories and six colours, in rows that scroll.
- An accessibility statement (ACCESSIBILITY.md) and an issue template for barriers.
- Whiteboard: right-click a selection to ask the AI about it (in your words, or explain, make a table, quiz me, check it on the web), or to copy, duplicate, group, order, lock or delete it. The AI sees the selection's words and a picture of it, can search the web with its provider's own search, and lists its sources.
- Notes: tables, horizontal rules, pictures and `$$` formulas are drawn in place while the file stays Markdown; click one to edit its source.
- The Notes graph has looks: Classic, and Constellation (a radial tree with curved branches and a ringed hub), chosen in Settings → Appearance or the graph's toolbar. Plugins can add their own (`contributes.graph`).
- Plugins are shown as cards with a cover picture, and their dialog shows pictures of the plugin at work.
- Plugins come from their creators' own GitHub repositories. Cards show the creator's GitHub avatar and the repository's stars; only a repository's owner can list or update its plugin, and installed plugins show **Update** when the creator releases a new version. Every plugin needs a cover and screenshots. The plugin dialog's warning sits at its bottom.
- better-vault.dev/plugins is a gallery of posts: kind tabs, search, Popular or New, and cards with each plugin's picture, creator and stars.
- Notes: tables are real tables you edit cell by cell (Tab, Enter, + for rows and columns, right-click to insert, delete or align), kept as Markdown.
- Whiteboard: a slim Ask AI bar; voice is turned into text on your device with Whisper (no key, audio stays on the device); Ask AI reads the notebook's selected sources first.

### Changed

- The Bot page's prompt has the chat's menu, model picker and context band.
- Finished answers in the chat and in bot threads show a character beside them.
- Notes tabs are folder-style, raised into the page.
- The Vault page shows folders and notebooks as frosted folders with sheets that rise on hover and badges for the kinds of file inside.
- Backups are format 9, with vault files. Older backups still import.
- Vault folders and notebooks take their own colour in full, and the badges for the kinds of file inside are larger, without a disc.
- The character sits at the top of an answer, not at its bottom.
- Plugin Studio tools fill their area without a frame.

### Fixed

- Piano coach counts a key in any octave, and its chips show the octave.
- The Notes block handle no longer overlaps text on macOS, and appears again after the page scrolls or a block changes size.
- The plugin dialog asks before uninstalling in a dialog of its own, instead of squeezing the question into its footer.
- The Notes block handle sits just before the text on macOS, measured from the text itself.
- Vault folders are frosted, see-through glass again, in light mode too.

## [0.10.0] - 2026-11-19

### Added

- YouTube videos as sources: paste a link in the Add sources dialog's Link tab (renamed from Web page) and the video's transcript is added from its captions, as NotebookLM does. Each paragraph starts with its time, and the reader plays the video in YouTube's privacy-enhanced player, starting at the time you press.
- Word, Excel, PowerPoint and EPUB files as sources, and text formats such as CSV, TSV, JSON, XML, YAML, HTML, logs and source code. Each source shows its real format and icon (CSV, Word document, YouTube video…) in the list, the reader and citations.
- OpenRouter and Kimi as AI providers.
- MCP gives agents everything in the app: notebooks and folders, sources (add text, links, PDFs and YouTube videos), notes with backlinks, skills, the calendar, chats, Studio outputs and bots. `describe_app` tells an agent what each part holds and what it may change; Settings → MCP has a switch for each part.
- Plugins: panels and themes that run in a sandbox with no network, installed from a `.bvplugin.json` file in Settings → Plugins. Each plugin lists what it asks to read or change, and gets only what you allow. Panels open from the Studio sheet.
- Creator mode through MCP: agents such as Claude Code build and update plugins with `install_plugin` and `update_plugin`; they arrive turned off for you to review.
- Pro and Max plans can be bought, through Dodo Payments. Subscribers' skills and plugins sync across their devices, on by default with a switch in Settings → Subscription.

### Changed

- Settings → MCP is redesigned, with Panel tabs for each agent's setup and a card of switches.
- The OpenCode check in Settings → AI providers is one status row with the version and where OpenCode is installed.
- Backups are format 8, with plugins; plugins in a backup come back turned off. Older backups still import.
- Payments and the billing portal move from Polar to Dodo Payments.

## [0.9.0] - 2026-11-18

### Added

- Skills: the + button opens a dialog to create a skill or fetch skills from skills.sh. Paste an `npx skills add …` command, a skills.sh link or a GitHub link, pick the skills found and import them.
- Bots can find skills on GitHub and add them to your skills, after your OK, or write a new one. Skills access in Edit bot is now Off, Read or Read & write.

### Changed

- Bots have a character of their own, drawn as line art in the bot's colour: a rounded, cube-like head with hatched pill eyes that turns in 3D toward the pointer, blinks, thinks, nods and hops, and wears a hat, glasses, a mustache or a bow tie of your choosing. It replaces the open-bot-avatar shapes; bots made with a shape get a matching look.
- The Bot page shows the bot list and the chat as two separate cards, like the Skills page, and every bot in it looks toward the pointer.

### Fixed

- Desktop app on macOS: the Bot page's + button no longer sits on the line under its header.

## [0.8.0] - 2026-11-17

### Added

- Bot: a new section under Calendar with bots, helpers that each have a name, a role, an animated face and one ongoing chat. Bots search your notebooks, sources, notes, skills and calendar, show a "Needs your OK" card before they create a note or add a calendar event, and a coordinating bot hands tasks to the others. It starts with Chief of Staff, Researcher, Note Taker and Planner, and you can make your own.
- Bot access: Edit bot → Access sets what each bot can use (notebooks, notes, calendar, skills, read or read and write) and can limit it to one vault.
- Bots can make bots: a bot with "Can make new bots" proposes a new bot, with its face and access, for your OK.
- Ten more bot faces: raven, cat, owl, fox, bunny, robot, star, fish, heart and vault.
- A typing indicator while a bot works.

### Changed

- Backups are format 7, with bots and their chats; older backups still import.

### Fixed

- Desktop app on macOS: the X that closes a sheet, and the dimmed area around it, respond to clicks again where they overlap the top bar.

### Security

- The website runs on Next.js 16.4.6, which fixes two cache leaks across root params (GHSA-mfr8-8qww-v76h, GHSA-vc7v-qv4w-wrv8).

## [0.7.0] - 2026-11-10

### Added

- Notes: linked Markdown notes in each vault, with `[[links]]` to notes, notebooks and sources across vaults, backlinks, tags, callouts, a live-preview editor, a quick switcher, keyboard shortcuts (press `?`) and a graph of everything they connect.
- Skills: SKILL.md files in each vault, edited in the app, attached to a chat from the prompt bar, and shared with AI agents.
- MCP (desktop app): Settings → MCP lets AI agents such as Claude Code, Cursor and Codex read your notebooks and read or write notes and skills, through a local server that is off by default.
- Chat: answers can include visuals (diagrams, tables, charts, timelines, steps, comparisons, key facts and flashcards), drawn by the app from what the model writes. Turn them off in Settings → Studio.
- Studio: a Canvas board of cards joined by arrows, saved as JSON Canvas, and a Notes tile. Settings → Studio turns tools on and off.
- Notebooks page: right-click menus on notebooks, folders, vaults and empty space.
- Calendar: preferences (week start, default view, time format, week numbers, working hours) and subscribed calendars from a URL, with editable titles and entries.
- An optional better-vault account, with email (confirmed by a 6-digit code) or Google. Settings → Account shows it and signs out; your notebooks stay on your device either way.
- Onboarding on first launch: your name, an optional account and a username, or continue without one.
- Settings → Subscription: the Pro and Max plans for Better Vault AI and Better Vault Cloud. They are coming soon; signing in works now.

### Changed

- The sidebar's first group is called Library, and only the chosen row is highlighted.
- The calendar fills the page, without its own header, arrows or search.
- Backups are format 6, with notes and skills; older backups still import.
- Google's desktop sign-in for Drive exchanges its codes through the better-vault backend, so the client secret is no longer in the app.

## [0.6.0] - 2026-11-05

### Added

- Calendar: a Calendar entry under All notebooks opens a full calendar (kloq) in the middle of the notebooks page. Drag on the grid or double-click to add an entry, drag to move it, pull an edge to change its length; day, week, month, agenda and year views. Entries are kept on this device with your notebooks and in backups (format 5). Settings → Calendar lists connected calendars and preferences, coming in a later version.
- Command palette: press ⌘K (Ctrl K on Windows and Linux) or the Search button to search every notebook, source, Studio output, folder and vault, including the text inside PDFs, and jump to the passage. It also runs actions (new notebook, add a source, switch tab, vault or theme) and opens any settings page.
- Vaults: separate spaces, each with its own notebooks and folders, a name, an icon and a colour. Everything you had is in “My vault”. Older backups import into “My vault”.
- Notebooks page, laid out like a Finder window: a side panel with Recent, All notebooks, pinned notebooks and your vaults; a toolbar with back and forward, an icon or list view and sorting, new notebook, new folder, import and search; and a path bar you can drop notebooks on. Notebooks can be pinned and moved to another vault.
- Sources: pictures in a PDF are kept with it and shown in the source sheet where their page ends; press one to see it larger. PDFs added before this version show their text only.
- Providers: DeepSeek, with your own key. It has no built-in web search, so Web mode stays off for it.
- Settings → AI providers: an Effort level for each provider (Default, None, Low, Medium, High, Max and more where the provider has them), used in chat and in the Studio.
- Chat: a new model picker, with providers in a rail, search and starred models; and, under the prompt, an Effort switch beside a usage ring showing how much of the model's context the last answer used, and the tokens sent and received in the chat.
- Settings → Appearance: a primary colour (Neutral, Blue, Violet, Teal, Green, Amber, Orange or Rose), tuned for light and dark mode.

### Changed

- Backups are format 5, with vaults and calendar entries; older backups still import.
- The model picker in the prompt bar is Panel's Model Picker; the old select is gone.

### Fixed

- A page that fails shows a short message with Reload and Go to notebooks, instead of a developer error. In development, contexts survive hot reloads, which caused “must be used inside its provider” errors.
- Google Drive: files picked in Google's Picker sometimes never appeared as sources. The Add source dialog no longer closes or pulls focus while the Picker is open, a refused or expired token is renewed once, the Picker reports its errors instead of waiting forever, scripts that failed to load are tried again, shortcuts open their file, files named without an extension are read by their type, and files that can't be read are named in a message.
- Sources: the source sheet joins the lines a PDF broke back into paragraphs, keeps headings and bullets apart, and renders Markdown sources.

## [0.5.0] - 2026-11-03

### Added

- Storage: connect Google Drive (drive.file only, with the Google Picker), OneDrive, Amazon S3 and Cloudflare R2 in Settings → Storage. Add sources from them, back up notebooks and restore from there, and save Studio exports.
- Audio Overview: two hosts, or one narrator, talk your sources through. Choose the format, the length (about 3, 7 or 12 minutes), the chat model that writes the script and the ElevenLabs voices. The player shows a wave per host and a transcript that follows along.
- Providers: OpenCode (Zen or Go key) for chat, and ElevenLabs for speech. The desktop app can check whether OpenCode is installed.
- Notebooks page: a dialog to name a new notebook and give it an icon, a colour and a folder; drop files on the page to start a notebook with them; folders, with breadcrumbs, search and sorting.
- Settings → Account: a local profile with your name and picture, connected accounts and what this device holds.
- Settings → About & Updates: the desktop app shows when an update is out, downloads it on request, asks to restart when it's ready and then links to the release notes.

### Changed

- The app is built with Vite and Hono instead of Next.js, and the desktop app with electron-vite. The desktop app runs the API in its own process: no local server or startup wait.
- Sign in with ChatGPT works in the desktop app only; the web app says it isn't supported.
- The mind map takes the whole Studio tab, like the whiteboard.
- On macOS the desktop app has no title bar; the window buttons sit above the app's own top bar.
- Backups are format 3, with folders and stored files; older backups still import.

### Security

- The web and desktop apps are served with a Content-Security-Policy: the page runs only its own scripts and Google's sign-in and Picker, and sends data only to its own API and the storage services. Also `nosniff`, a referrer policy and a permissions policy.
- The `shadcn` command-line tool moved to development dependencies; production dependencies have no known vulnerabilities.

### Fixed

- Windows: the desktop app was signed with the macOS certificate, so installed apps refused every update. Windows builds are no longer signed with it. **Apps on 0.4.x for Windows need to be reinstalled once by hand** from the download page; later versions update themselves.
- The notebook's top bar and the Audio Overview fit on phones.

## [0.4.2] - 2026-11-01

### Added

- Sign in with ChatGPT: OpenAI can use your ChatGPT plan instead of an API key, through OpenAI's official sign-in for open-source apps. The tokens stay with the local server, never in the browser.

### Changed

- The providers' logos in the app are their own marks, from theSVG.
- Panel's sheet is updated: text in a sheet can be selected with the mouse.
- The landing page shows the Studio tools one at a time on a stage built from the app's own viewers, with a walkthrough in which a cursor uses each tool and handwritten notes explain it. Anatomy draws a real figure with the app's renderer.

### Fixed

- The desktop app no longer shows a File/Edit/View menu bar on Windows and Linux.

## [0.4.1] - 2026-10-30

### Added

- The first desktop installers: a signed and notarized DMG for macOS (Apple silicon and Intel), an installer for Windows, and an AppImage and a .deb for Linux, available from better-vault.dev/download and this release.

## [0.4.0] - 2026-10-30

### Added

- A desktop app for macOS, Windows and Linux, built with Electron. It shows the same interface as the web app, runs the app's server on your computer, and keeps notebooks in a SQLite file (`better-vault.sqlite` in the app's data folder) instead of the browser. Backups from the web app import into it.
- Automatic updates for the desktop app from GitHub releases, with **Check for Updates…** in the menu. macOS builds are signed and notarized.
- A macOS installer window with a sharp Retina background, an arrow and an instruction to drag the app to Applications.
- A Desktop workflow that builds the installers for every published release and attaches them to it.
- A desktop app page in the documentation.
- A download page on the website (better-vault.dev/download) that offers the installer for your system, with the Download link next to Roadmap.
- Root scripts for the website and the desktop app: `setup`, `site:dev`, `site:check`, `desktop:dev`, `desktop:start`, `desktop:check` and more.

### Changed

- Storage goes through one interface with two stores, IndexedDB in the browser and SQLite on the desktop, and the database tests run against both.
- The documentation, README and contributing guide are rewritten in plain prose, with tables for options and steps for procedures.
- The roadmap moves the desktop app to shipped and renumbers the next milestones.

## [0.3.0] - 2026-10-27

### Added

- A website at better-vault.dev, its own project in `site/`: a landing page, and documentation built with Fumadocs (getting started, providers, privacy, self-hosting, every Studio tool, a comparison with NotebookLM, FAQ, roadmap and contributor guides), with search and "Copy Markdown" on every page.
- Search engine and AI assistant support: page titles, descriptions and canonical links, social cards, structured data (JSON-LD), a sitemap, robots.txt, `llms.txt`, `llms-full.txt`, and Markdown versions of the docs for agents that ask for them.
- A roadmap (ROADMAP.md and `/docs/roadmap`), including a desktop app.

### Changed

- The website deploys only when a maintainer starts the Deploy site workflow, not on every push.

## [0.2.0] - 2026-10-27

### Added

- Slide decks in the Studio: detailed or presenter decks with speaker notes, a slide rail, full-screen presenting, and downloads as PowerPoint (editable) or PDF.
- Infographics in the Studio, drawn by your provider's image model (OpenAI GPT Image or Google Gemini) from a brief written from your sources, with its citations beside the picture. Choose the orientation, style, detail and image model.
- Anatomy in the Studio: the model designs a real object whose working explains your sources and builds it part by part, drawn in isometric with Anatomy's kit. Point at a part to read what it does, step through how it works, take it apart, and download it as PNG or SVG.
- Whiteboard in the Studio: an Excalidraw-like board with its tools and shortcuts (shapes, arrows, lines, pen, text, pictures, eraser), a style panel, layers, groups, locking, undo, copy and paste, and zoom. Boards fill the Studio tab: the name and last edit show on the board's icon, and downloads, rename and delete are in its menu. They save as you draw and download as PNG, SVG or JSON. **Annotate** opens a mind map, Anatomy figure or infographic on a new board to draw over it.
- Several chats per notebook: History lists them by day, with New chat, rename and delete. Existing chats become each notebook's first conversation.

### Changed

- Citations are small numbered marks with a preview of the passage, answers list their references as footnotes, and reports have a new contents panel with reading progress. These replace the Rare UI components, which are no longer used.
- The top left is Panel's button group: Settings and Create (formerly Add), with History on the Chat tab. The notebook's name moves to the top centre.
- About no longer lists the libraries better-vault is built with; they are credited in the README.

### Fixed

- The contents of a long report can be scrolled to the end.
- PDF text no longer shows boxes for characters the file gives no text for; sources added earlier are cleaned too.
- Mind maps show their tree and diagram again.

## [0.1.0] - 2026-10-24

### Added

- Notebooks with sources from PDF, Markdown and text files, web pages and pasted text; per-source selection and a reader that opens at a cited passage.
- Chat grounded in the selected sources with "[n]" citations shown as Rare UI chips and source cards, or Web mode with the provider's own search (OpenAI, Anthropic, Google).
- Bring your own model: OpenAI, Anthropic, Google, Ollama and LM Studio, with model lists loaded from each provider.
- Studio sheet with Reports (four formats, suggested formats, length, document view with contents), Flashcards, Quiz, Data table and Mind map (interactive tree and 11 more diagram kinds drawn with Pele).
- Downloads as Word (with citations as footnotes), Excel, CSV, Markdown, PNG and SVG.
- Settings sheet with nested sheets for providers, appearance, language, data (backup export/import, delete all) and about.
- Local-first storage in IndexedDB; JSON backups never include API keys.
- Next.js 16 app with Panel UI, shadcn fallbacks, Rare UI web search and Hugeicons.
- i18next localisation with typed keys, a language registry ready for right-to-left languages, and `npm run i18n:check`.
- Project documentation: README, AGENTS.md, CLAUDE.md, contributing guide, code of conduct, security policy, issue and pull request templates, and CI.

[Unreleased]: https://github.com/better-vault/better-vault/compare/v0.15.0...HEAD
[0.15.0]: https://github.com/better-vault/better-vault/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/better-vault/better-vault/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/better-vault/better-vault/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/better-vault/better-vault/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/better-vault/better-vault/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/better-vault/better-vault/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/better-vault/better-vault/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/better-vault/better-vault/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/better-vault/better-vault/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/better-vault/better-vault/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/better-vault/better-vault/compare/v0.4.2...v0.5.0
[0.4.2]: https://github.com/better-vault/better-vault/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/better-vault/better-vault/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/better-vault/better-vault/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/better-vault/better-vault/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/better-vault/better-vault/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/better-vault/better-vault/releases/tag/v0.1.0
