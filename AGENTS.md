# better-vault: guide for contributors and AI agents

better-vault is an open-source, bring-your-own-model alternative to Google's NotebookLM ("Gemini Notebook"). This file holds the concepts, decisions and rules that are easy to forget. Read it before changing code.

## Core concepts

| Concept              | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Notebook**         | A workspace with its own sources, chats (conversations, listed in History) and Studio outputs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **Source**           | A document added to a notebook: pasted text, a file (PDF, Word, Excel, PowerPoint, EPUB, Markdown, CSV and other text) or a link (a web page, or a YouTube video's transcript from its captions). It is stored as plain text and split into **chunks** for retrieval; its `kind` says how it is read and shown, its format (`lib/sources/formats.ts`) gives its icon and label. A source can be selected or deselected; only selected sources are used as context.                                                                                                                                                                                                         |
| **Chat mode**        | **Sources** (default): the model answers only from the notebook's selected sources and cites passages as `[n]`. **Web**: the model may also use its provider's own web search.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **Studio**           | The sheet opened by **Create**. It holds **tools** (Audio Overview, Report, Flashcards, Quiz, Data table, Mind map, Anatomy, Slide deck, Infographic, Artifacts, Whiteboard). Each tool opens a **dialog** of options, except **local** tools (the Whiteboard), which are made in the browser at once.                                                                                                                                                                                                                                                                                                                                                                     |
| **Output**           | One generated Studio result (for example "Entrepreneurship Flashcards"). It is listed under the tools and opened in a **viewer** in the Studio tab.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **Notes**            | Obsidian-style Markdown notes in a vault (`lib/db/notes.ts`, `components/notes/`): `[[links]]` to notes, notebooks and sources across vaults, backlinks, a graph and Obsidian's keys. Skills (`lib/db/skills.ts`) are SKILL.md files in a vault. The desktop app's MCP server (`desktop/src/mcp/`, one file per area, tested with `npm run desktop:test`) gives agents every area (notebooks, sources, notes, skills, calendar, automations, chats, outputs, bots, plugins), with a switch per area for changes; never settings or keys. `describe_app` tells agents what each area holds.                                                                                 |
| **Bot**              | A persona drawn as better-vault's own character, a seated robot (`components/bot/character/`: parts cut from the approved art in `public/art/bots`, coloured and put together on a canvas; a pose model and accessories in slots, ids in `lib/bot/look.ts`), with one ongoing thread (`lib/db/bots.ts`, `components/bot/`). `/api/bot` only declares its tools (`lib/bot/tools.ts`); the page runs them on the user's data (`lib/bot/run-tool.ts`): reads at once, writes after a card that asks (`components/bot/approval-card.tsx`: its button names the change, and the whole text can be read first), and `ask_bot` hands a task to another bot (one level, no loops). |
| **Automation**       | What runs on its own while the app is open (`lib/db/automations.ts`, `lib/automations/`, `components/automations/`): a trigger (a schedule, a new source, or days before a calendar entry) starts one Studio tool on a notebook's sources. `AutomationRunner` checks every minute in the page under a Web Lock, so one tab runs them; runs are made with the user's own keys like any Studio output, and `askFirst` keeps a run waiting for an OK. `/api/automations/draft` only turns a sentence into a draft; nothing runs on a server. Agents reach them over MCP (`desktop/src/mcp/automations.ts`), where new ones arrive paused.                                     |
| **Plugin**           | Panels and themes made by the user or an agent (`lib/plugins/`, `components/plugins/`): a manifest with permissions and a few text files. Panels run sandboxed in `public/plugin-host.html` (no `allow-same-origin`, a CSP that loads nothing) and reach data only through the bridge (`lib/plugins/bridge.ts`), checked against what the user granted. Themes set only colour tokens. They arrive turned off. **Creator mode**: agents build them over MCP (`describe_app`, `install_plugin`).                                                                                                                                                                            |
| **Desktop app**      | The same app inside Electron (`desktop/`) for macOS, Windows and Linux. It runs the app's API in Electron's main process and stores data in SQLite instead of IndexedDB; the interface is identical.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **Provider / model** | Where a request goes: OpenAI, Anthropic, Google, OpenRouter, Kimi, DeepSeek, Mistral, xAI, Perplexity, Qwen, MiniMax, NVIDIA, Hugging Face, OpenCode, Ollama or LM Studio, plus a model id; ElevenLabs only speaks (Audio Overviews). Chosen in the prompt bar; keys are entered in Settings.                                                                                                                                                                                                                                                                                                                                                                              |

## Interface

The repository holds the app, the website and a desktop shell. The **app** is the root project, a Vite + React single-page app with a small Hono API: notebooks at `/`, a notebook at `/notebook/:id` (paths from `lib/routes.ts`, routes in `src/router.tsx`); people run it themselves, and nothing hosts it for them. The **desktop app** (`desktop/`, its own npm project) packages that same app with Electron; see "Desktop app" below. The **website** (landing page and Fumadocs docs, deployed at better-vault.dev) is its own Next.js project in `site/`, with its own `package.json`, lockfile and checks; it never links into a running app. The rest of this section describes the app.

- **Top left:** Panel's `ButtonGroup` (small buttons): **Settings** (opens the Settings sheet, whose rows open nested sheets with `Sheet.Next`) and **Create** (opens the **Studio sheet**: tools grid and outputs list) share a track; on the Chat tab, the white **History** button follows in a track of its own and opens the History sheet (the notebook's chats).
- **Top centre:** the notebook's name, opening a menu to switch, create, rename or delete notebooks.
- **Top right:** tabs switch the main view: **Chat · Sources · Studio**.
- **Bottom centre, in the Chat tab only:** the **prompt bar** (Panel `Prompt`) with the model picker and the Sources/Web switch. It does not appear over the Sources or Studio views.
- Choosing a tool closes the Studio sheet and opens the tool's Panel `Dialog`. Choosing an output closes the sheet, switches to the Studio tab and shows its viewer.
- **Rule: a choice in a sheet that opens a dialog closes the sheet first.** Such dialogs are rendered outside the sheet (workspace state in `components/workspace/workspace-context.tsx`, or beside the `<Sheet>`), because closing a sheet unmounts its content.
- Each assistant answer cites passages with small numbered marks (`components/chat/citation.tsx`, a preview card on hover or focus) and shows its sources as cards under the answer (`components/chat/answer-references.tsx`), notebook sources and web results alike: each looks like what it is and carries the answer's own numbers, and pointing at a card or a number lights the other (`components/chat/lit-source.tsx`). The chat's cards (sources, files, changes waiting for an OK) share the pictures and surface in `components/chat/card-art.tsx`: no borders and no rules.

## Decisions (do not change without discussing first)

1. **Local-first.** All user data lives on the user's device. An account is **optional** and only for the subscription (Better Vault AI, Better Vault Cloud and sync, see "Backend" below); every feature works without one. Notebooks, notes and the user's own keys never go to the backend. The one exception, agreed with the maintainer: a subscriber's **skills and plugins** sync through the backend (`lib/account/cloud-sync.ts`, `/v1/sync/:type`) while sync is on (the default, with a switch in Settings → Subscription); plugins synced in are checked again and arrive turned off. Data lives in the browser's IndexedDB (Dexie) in the web app, and in a SQLite file in the desktop app. Both are stores behind one `Backend` interface (`lib/db/backend.ts`); components only use the functions in `lib/db/*.ts`, never a store directly. The app's own API keeps no database and no sign-in: its routes are stateless (accounts live only in the separate backend). A schema change needs a new Dexie version with an upgrade **and** a new SQLite migration (`lib/db/sqlite/store.ts`), and a backup format change keeps old backups importable (`lib/db/backup.ts`).
2. **Bring your own key.** Keys are stored in the browser and sent with each request in the JSON body. Routes never log or store them. Error messages must never echo a key. The one exception is **Sign in with ChatGPT** (`lib/chatgpt/`, OpenAI's "ChatGPT plan usage" for open-source apps): OpenAI asks that its tokens stay out of browser storage and that refreshes of the rotating token are serialized, so it works **in the desktop app only** (`createApi({ desktop: true })`; the web app answers that it is not supported) and the main process keeps them in owner-only files (`chatgpt-auth.json`, `chatgpt-host.json` in `BETTER_VAULT_DATA_DIR`, the desktop app's data folder). The page only stores who is signed in (`ProviderSettings.chatgpt`) and sends `credentials.chatgpt: true`. Plan requests must stream, use `store: false` and omit the settings OpenAI rejects; `lib/chatgpt/model.ts` does this for every call. `BETTER_VAULT_ALLOW_CHATGPT=false` turns it off in the desktop app too. **Storage** sign-ins follow the same rule (`lib/storage/`): the web app signs in to Google and Microsoft in the browser (`web-oauth.ts`), the desktop app's main process keeps the refresh tokens in `storage-auth.json` (`desktop-oauth.ts`); S3/R2 keys travel in the request body like provider keys. Google Drive uses only the `drive.file` scope and the Google Picker. The OAuth apps' public ids come from `VITE_*` build variables (`vite.shared.ts`, repository variables in CI).
3. **Web search uses only the provider's built-in tool** (`openai.tools.webSearch`, `anthropic.tools.webSearch_*`, `google.tools.googleSearch`, `xai.tools.webSearch`, Perplexity's own through its request options). No third-party search APIs. Models without one (Ollama, LM Studio) cannot use Web mode; the toggle is disabled.
4. **AI calls go through the Vercel AI SDK** (`ai` v7 and `@ai-sdk/*`). Never call provider HTTP APIs for generation directly. (Listing models and ElevenLabs voices is the exception; see `server/routes/models.ts` and `server/routes/voices.ts`.)
5. **Audio overviews use ElevenLabs through the AI SDK** (`@ai-sdk/elevenlabs`, `generateSpeech`; Text to Dialogue for `eleven_v3`/`eleven_v4`). The chat model writes the two hosts' script; the recording is kept as a file beside the output (`lib/db/blobs.ts`), not in its data. Listing the voices (`server/routes/voices.ts`) is a direct call, like listing models. No video overviews.
6. **Mind maps and diagrams** are Mermaid text rendered to SVG with [Pele](https://pele.run). The model writes Mermaid, and the server validates it with Pele and asks the model to repair it on error.
7. **Anatomy figures are generated by the model, every time.** The model designs a real object whose working explains the sources (parts, assemblies, steps, with citations), then builds its geometry from a small vocabulary of shapes (box, cylinder, rod, spring, ball, needle, cable) and details the renderer draws (groove, screws, ruler, knurl, …). `studio/tools/anatomy/validate.ts` closes small gaps itself and sends floating or overlapping parts back to the model (two repairs at most). Figures are drawn with Anatomy's MIT kit, copied unchanged into `studio/tools/anatomy/kit/` (keep its notice; don't edit it). Never ship ready-made figures, community figures included: they may be used only as local test data, outside the repository. The example in the prompt and the tests (`example.ts`) is our own.

8. **Pictures come from the provider's image model** (`lib/ai/catalog.ts` `imageModels`: OpenAI GPT Image or Google Gemini image models), through the AI SDK's `generateImage`. The image model is chosen per output in the tool's dialog and its key is sent with that request only (`imageCredentials`). No third-party image services.
9. **Artifacts run sandboxed.** The model writes one self-contained HTML page (`studio/tools/artifact/`), checked for anything loaded from the network and repaired once. It is shown by `components/sandbox-frame.tsx` in the plugin host (`public/plugin-host.html`, `sandbox="allow-scripts"`, a CSP that loads nothing) with **no bridge**: an artifact never reads or changes the user's data.
10. **Local tools** (`local` in a tool's definition, the Whiteboard) are made and edited in the browser: no route, no model, no sources. Their viewers save edits with `onDataChange`. Boards store theme palette names, not colours, so they follow light and dark mode; exports resolve them to the light theme.

## Backend

The optional backend is its own repository, [better-vault-backend](https://github.com/better-vault/better-vault-backend): Express on Cloudflare Workers with Neon, R2, Polar and Better Auth. The app reaches it only through `lib/account/` (its URL is `lib/account/config.ts`, `VITE_BETTER_VAULT_API`).

- **Account:** sign-in opens the backend's `/v1/login` (a popup on the web, the system browser and a loopback on desktop, `desktop/src/account.ts`); the session token is kept in settings and sent as a bearer token.
- **Better Vault AI** is the `bettervault` provider: one model id (`better-vault`) that `lib/ai/providers.ts` sends through the backend's metered `/v1/ai/messages` with the session as its key. The UI never names the model behind it. It is enabled by `lib/account/account.ts` while a plan is active and hidden from Settings → AI providers.
- **Plans** (Pro $4.99, Max $9.99) and usage-based billing live in **Dodo Payments**: usage-based products with the `ai.credits` meter, free up to each plan's credits; credit maths in the backend's `src/credits.ts`. Keep plans profitable when changing either. The backend's `SUBSCRIPTIONS` var opens or closes plans; the app follows `/v1/me` or `/v1/status`.
- **Sync:** `/v1/sync/skill` and `/v1/sync/plugin` keep subscribers' rows (newest `updatedAt` wins, deletes as tombstones, pulls by the backend's receive time).
- **Google's desktop client secret** lives only in the backend (`/v1/oauth/google/*`); never put it back in the app.

## Desktop app

The desktop app is the web app, not a copy of it. electron-vite (`desktop/electron.vite.config.ts`) builds three parts into `desktop/out/`: the main process, the preload script, and the page, which is the root app's own Vite build (shared settings in `vite.shared.ts`). The main process (`desktop/src/main.ts`) serves the page to the window as `app://better-vault` (`desktop/src/protocol.ts`), so the origin, and with it localStorage, stays the same across launches. Requests to `/api/…` are answered in the main process by the same Hono API as the web app (`server/app.ts`); there is no local server or port. On macOS the window has no title bar: its buttons sit in a strip above the app's top bar (`data-window-bar`, styled in `src/styles/globals.css`).

Data goes to `<userData>/better-vault.sqlite` through Node's built-in `node:sqlite`. The preload script (`desktop/src/preload.ts`) exposes `window.betterVault`; `lib/db/store.ts` picks the desktop backend when it exists, and `lib/db/live.ts` re-runs live queries when the main process reports changed tables. Updates come from GitHub releases through `electron-updater`. Packaging is `desktop/electron-builder.config.mjs`, including the installer window (`desktop/build/dmg/`, rendered by `desktop/scripts/dmg-background.py`).

**Rule: every change to the web app must keep working in the desktop app.** Interface changes reach it on their own. In the same change, update `desktop/` and run its checks when you:

- change `lib/db` (add the method to `Backend`, both stores, `backendMethods` and `writes`; the contract tests in `lib/db/db.test.ts` run on both stores),
- add an API route, a server dependency, a file the server reads at runtime, or an environment variable,
- use a browser feature Electron handles differently: new windows or `target="_blank"`, downloads, file pickers, the clipboard, notifications or permissions,
- change `vite.shared.ts`, `index.html`, `public/` or anything else the page's build uses.

Keep the desktop shell thin: desktop-only behaviour belongs in `desktop/src/`, and the page learns it is on desktop only through `lib/desktop/bridge.ts`.

## UI rules

- **Components:** Panel UI first (`components/panelui`, added with `npx shadcn@latest add @panelui/<name>`). Use shadcn (`components/ui`) only when Panel has no such component. Do not add other component libraries (Rare UI was removed on purpose); build what is missing from Panel and shadcn parts, with a design of our own. Do not hand-edit vendored components unless necessary, and note why in the file.
- **Calendar:** the calendar is [kloq](https://coss.com/kloq/docs), copied from its registry into `components/kloq/` (MIT, keep its `LICENSE`). It is the one other component library, chosen by the maintainer. Its `lucide-react` imports point at `components/kloq/lib/icons.tsx`, which draws them with Hugeicons; after re-running `npx shadcn@latest add @kloq/kloq`, point them there again and move the files from `src/components/kloq` to `components/kloq`. `src/styles/calendar.css` hands the app's tokens and fonts back to it. Entries are stored through `lib/db/calendar.ts` (the `calendar` table), never kloq's localStorage, and kloq's own ⌘K and design mode stay off.
- **Colours:** only semantic tokens (`bg-card`, `text-muted-foreground`, `text-info`, `bg-chart-3`, …) from `src/styles/tokens.css`, which holds the Panel palette (`site/app/tokens.css` is a copy; keep the two in step). Never use raw colours like `bg-neutral-800` or hex values in app code.
- **Icons:** only [Hugeicons](https://hugeicons.com): `import { HugeiconsIcon } from "@hugeicons/react"` and icons from `@hugeicons/core-free-icons`. No lucide or other sets. The small glyphs built into Panel components are left as they ship. The exceptions are brand marks: the providers' logos in the app (`lib/ai/provider-icons.ts`, theSVG's single-colour marks drawn by `components/provider-icon.tsx`) and on the website (`site/public/providers`) the desktop systems' logos on the download page (`site/public/platforms`) and the file-format badges on the Vault page (`public/formats`), each with a README.
- **Nib and the art:** Nib is the better-vault character. Its art (`public/art/nib`, drawn by `components/nib/nib.tsx`) is made with image generation and never redrawn by hand in SVG. Use a pose only where Nib does the thing the place is about, and never in a page whose content is the picture (Anatomy, Mind map, Report). A place with nothing in it, waiting or gone wrong uses `NibEmpty`. The **pixel scenes** (`public/art/scenes`, `components/pixel`) are whole pages or a dialog's picture: onboarding, updates, and on the website the hero and footer. `font-pixel` (Pixelify Sans) is only for words that are part of a scene. Grounds are flat (`bg-pad`, `bg-sky`, `bg-ice`, `bg-peach`), with `text-on-pad` ink inside `theme-light`; no gradients behind UI. Every scene has a `-still` shown under reduced motion. Nib is one still per pose (and a `-blink` of its eye) that `components/nib/live.ts` moves with WebGL from its rig in `components/nib/rigs.ts`; `site/components/site/live-art.ts` is the website's copy, so change both. Put grounds that hold buttons inside `theme-light`.
- **Studio viewers:** one header for all (`components/studio/output-viewer.tsx`); a tool's client says how its page is laid out (`ground`, `contained`, `measured`, `fill`). A redesign keeps every control and text the viewer has.
- **Frame and panels:** beside the vault sidebar, a page is a panel (`page-panel`, `src/styles/globals.css`) on the frame (`bg-frame`): two panels when it has a list beside it (Bots, Skills), one otherwise. No rule separates the sidebar from the page. The sidebar has one row per page and no sub-menus; only the chosen vault lists its pinned notebooks. A page's own top bar is `data-window-bar="beside"`, so macOS leaves room for the window's buttons only where they are.
- **Text:** every user-facing string in the app goes through i18next (`useTranslation`, `t("…")`). No hard-coded UI strings. English in `locales/en/*.json` is the source of truth. Keys are typed, so a missing key is a type error. The website and docs are English only: landing copy lives in `site/lib/site/copy.ts` and docs in `site/content/docs/*.mdx`.
- **Every locale is complete, always.** A string added or changed in `locales/en` is translated into **every** locale under `locales/` in the same change; never leave an English value in another language's file, and never merge a change that does. Only names stay as in English (better-vault, Nib, providers, file formats, key names), listed in `ALLOWED_SAME` in `scripts/check-locales.mjs`. Check the translation itself, not just the keys: the meaning matches the English, `{{placeholders}}` and `<tags>` are kept, and plural keys have every form the language uses (`Intl.PluralRules`: Arabic needs `_zero`, `_one`, `_two`, `_few`, `_many`, `_other`; a missing form falls back to English). `npm run i18n:check` fails on a missing or extra key, a missing plural form, or a value left in English. When reviewing a translation PR, also read a sample of each namespace and open the app in that language (right-to-left for `dir: "rtl"`).
- **Direction:** use logical utilities (`ms-*`, `pe-*`, `start-*`, `text-start`) so right-to-left languages work.
- **CSS:** keep a single `@layer components` block in `src/styles/globals.css`.
- **Scrolling:** pages scroll in shadcn's `ScrollArea` (`components/ui/scroll-area.tsx`), never the browser's bar. Panel sheet and dialog bodies have their own.
- **Accessibility:** icon-only buttons need an `aria-label` (translated). [ACCESSIBILITY.md](ACCESSIBILITY.md) is the project's statement: keep its known limitations current when a change adds or fixes one.
- **Content-Security-Policy:** the built app is served with one (`lib/security/csp.ts`, applied by `server/node.ts` and `desktop/src/protocol.ts`). The page may run only its own scripts (the inline theme script by hash) and Google's sign-in and Picker, and may call only its own API and the storage services. A feature that loads a script, frame or API from a new host in the browser must add that host there; calls to AI providers go through the app's API and need nothing.

## Code map

```
index.html, src/          the page: entry (main.tsx), routes (router.tsx), styles (globals.css, tokens.css)
server/                   the API (Hono): app.ts mounts the routes; node.ts serves the built app (`npm start`)
  routes/chat             streamText: Sources (grounded) or Web (provider search)
  routes/automations-draft  an automation drafted from a sentence (structured output)
  routes/bot              one turn of a bot's thread; its tools are declared here and run in the page
  routes/skills-fetch     SKILL.md files from a GitHub repo (what npx skills add from skills.sh installs)
  routes/studio           one Studio generation, validated against the tool's schema
  routes/models           list a provider's models with the user's key
  routes/sources-parse    PDF / web page → plain text
vite.config.ts            the web app's Vite config (dev server serves the API too); vite.shared.ts is shared with desktop
components/panelui        Panel UI (vendored registry code)
components/kloq           kloq, the calendar (vendored registry code; icons drawn with Hugeicons)
components/ui             shadcn fallbacks (vendored)
components/providers      app-wide providers (theme, i18n, Sheet.Stage)
components/workspace      the notebook screen: top bar, sheets, tabs, prompt, views
components/nib            Nib's poses, what moves them, and NibEmpty (empty, waiting and error states)
components/pixel          pixel scenes and the cell-by-cell change between them
components/onboarding     the first run: five pixel scenes
components/updates        the desktop app's update alert
components/bot            the Bot section: roster, thread, approval cards, the runtime that runs bots' tools, and character/ (the bot character)
studio/                   Studio tools: registry, shared dialog fields, one folder per tool
lib/ai                    providers, model catalog, web-search tools, prompts
lib/automations           when automations are due (triggers.ts), what a run does (engine.ts), the draft schema
components/automations    the Automations page, its dialogs and sheet, and the runner mounted in AppProviders
lib/bot                   bot tools (schemas and the in-page runner), access, looks and colours, starter bots
lib/db                    data functions and hooks; Backend interface; Dexie (web) and SQLite (desktop) stores
lib/desktop               the bridge type the desktop preload puts on window.betterVault
lib/grounding             chunking, retrieval and citations
lib/i18n                  language registry and i18next setup
locales/<lng>/*.json      translations
desktop/                  the desktop app: its own npm project (Electron, electron-builder)
  src/                    main process (app:// protocol with the API, SQLite over IPC, menu, updates) and preload
  electron.vite.config.ts the build of main, preload and the page (→ out/)
  scripts/                dmg-background.py
  build/                  app icon, macOS entitlements, DMG background (1x, 2x and its source)
site/                     the website: its own Next.js project (see below)
  app/(home), app/docs    landing page, and the Fumadocs docs layout and pages
  content/docs            the documentation, as MDX (sidebar order in meta.json)
  lib/site                site name, URL, description, landing copy, tool list, llms.txt, social card
  components/site         landing page parts: hero, isometric figures, provider diagram, Studio stage
  components/site/studio-stage   the Studio walkthrough; its scenes follow the app's viewers, and anatomy/ is a copy of studio/tools/anatomy's renderer (copy it again when that changes)
  app/sitemap.ts, robots.txt, llms*.txt, llms.mdx, proxy.ts   SEO and files for AI agents
  lib/dither, components/dithercn   the hero's dither engine, copied unchanged from its registry
```

## How to…

- **Add a Studio tool:** create `studio/tools/<id>/` with `definition.ts` (id, icon, tint, option schema and defaults), `server.ts` (prompt and output schema), `dialog.tsx` (options form) and `viewer.tsx` (output view). Register it in the client and server registries and add its strings under `studio` in `locales/en/studio.json`.
- **Add a local tool** (made in the browser, like the Whiteboard): give its `definition.ts` a `local: { blank }` and no `server.ts` or dialog; its viewer receives `onDataChange` to save edits. Mark its client `immersive` to give the viewer the whole tab: the page drops its header and passes the title, downloads, rename and delete as `chrome` for the viewer to show. Register it in `studio/client.ts` and `studio/definitions.ts`; the Studio sheet creates it at once and opens it.
- **Add a UI language:** copy `locales/en/` to `locales/<code>/`, translate every value, give each plural key the language's own forms, import it in `lib/i18n/resources.ts`, add it to `lib/i18n/config.ts`, run `npm run i18n:check`, and check the app in that language.
- **Add a provider:** add it to the catalog in `lib/ai/catalog.ts` and handle it in `lib/ai/providers.ts` (model factory, optional web-search tool, model listing).

- **Change stored data:** add or change the row type in `lib/db/types.ts`, the `Backend` method in `lib/db/backend.ts`, both stores (`dexie-backend.ts` with a new Dexie version if indexes change, `sqlite/store.ts` with a new migration), and `writes` for any table a write touches. Add a test to the contract suite.

- **Add a docs page:** add `site/content/docs/<slug>.mdx` with a `title` and a 150–160 character `description` (quoted in the frontmatter), and list it in the folder's `meta.json`. Open with a plain sentence that says what the page is about. The sitemap, llms.txt, search and social card pick it up automatically.

## Writing docs

Docs, the README and CONTRIBUTING are read by people new to the project, so they are written as prose, in the style of [ui.shadcn.com](https://ui.shadcn.com/docs).

Open each page with one plain sentence that says what the thing is or what the page gives you. Write short paragraphs of one to three sentences, in the second person ("you"), in plain words. Introduce every command with a sentence that says what it does, and when useful follow it with one that confirms the result.

Explain in sentences. **Do not use a bullet list to stand in for an explanation**, and do not make lists of bold labels with fragments after them. Use the structure that fits the content:

| Content                                        | Use                                                                                 |
| ---------------------------------------------- | ----------------------------------------------------------------------------------- |
| A procedure                                    | `<Steps>` with a short `###` heading per step, or a numbered list in Markdown files |
| Options, settings, comparisons, file locations | A table                                                                             |
| Several related points                         | Paragraphs, with the key term in bold once                                          |
| Short parallel items: links, credits, examples | A bullet list is fine                                                               |

Headings are short noun phrases or tasks ("Add an API key"), never questions answered by "See …". Link with descriptive text ("[Privacy](/docs/privacy) explains what is sent where"), not "see here". AGENTS.md and CLAUDE.md are reference files for agents and may use lists.

## Commands

The project uses **npm** (not pnpm or yarn). Keep `package-lock.json` committed and use `npx` for one-off tools.

```bash
npm run dev        # start on http://localhost:3000 (Vite, with the API)
npm run lint       # ESLint
npm run typecheck  # tsc
npm test           # Vitest
npm run i18n:check # every locale has the same keys as English
npm run build      # production build into dist/ (page and server)
npm start          # run that build on http://localhost:3000
```

The website has its own commands, run inside `site/` (`npm install` there first):

```bash
npm run dev        # start on http://localhost:3001
npm run lint && npm run typecheck && npm run build
```

The root `package.json` runs all three projects. `npm run setup` installs them; then:

```bash
npm run site:dev       # the website on http://localhost:3001
npm run site:check     # the website's lint, typecheck and build
npm run desktop:dev    # the desktop app with hot reload (electron-vite dev)
npm run desktop:start  # the desktop app on a production build
npm run desktop:check  # the desktop typecheck and an unpacked app in desktop/release/
npm run desktop:dist   # installers for this system
```

The same desktop commands also exist inside `desktop/` (`npm install` there first):

```bash
npm run build         # build main, preload and the page into desktop/out
npm run start         # open that build (electron-vite preview)
npm run dev           # open the app with hot reload (electron-vite dev)
npm run typecheck
npm run pack          # unpacked app in desktop/release/ for this system
npm run dist          # installers (DMG, NSIS, AppImage, deb) for this system
```

## Workflow

- **Commit every change** with a [Conventional Commit](https://www.conventionalcommits.org) message (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `ci:`).
- **Push** to GitHub when a set of tasks is complete.
- **Versioning:** SemVer, starting at 0.1.0. The version lives in `package.json`, and `CHANGELOG.md` collects changes under "Unreleased".
- **Releases:** when a phase is complete, **ask the maintainer whether to release**. Only on a yes: bump the version, move "Unreleased" under the new version in the changelog, tag `vX.Y.Z` and create a GitHub release. The desktop app takes its version from the root `package.json`. Publishing the release starts the **Desktop** workflow (`.github/workflows/desktop.yml`), which builds the installers on macOS, Windows and Linux and attaches them, with the `latest*.yml` files the updater reads, to that release. Check that the run succeeds.
- **Website:** better-vault.dev does not deploy on push (`site/vercel.json` sets `git.deploymentEnabled: false`). It deploys only through the **Deploy site** workflow (`.github/workflows/deploy-site.yml`), which fires a Vercel deploy hook stored as the `VERCEL_DEPLOY_HOOK` secret. After each release, ask the maintainer whether to update the site, and run the workflow only on a yes, once the release's Desktop workflow has attached the installers. (The download page also re-checks a release without installers every few minutes, `site/lib/site/releases.ts`, so an early deploy fixes itself.)
- Before pushing: `npm run lint && npm run typecheck && npm test && npm run i18n:check && npm run build`, the website's checks in `site/` when it changed, and the desktop checks in `desktop/` (`npm run typecheck && npm run pack`) when the change falls under the desktop rule above.

## Roadmap

The roadmap lives in [ROADMAP.md](ROADMAP.md) and on the site at `/docs/roadmap` (`site/content/docs/roadmap.mdx`). Keep the two in step.
