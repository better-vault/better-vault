import { Hono } from "hono";
import { setDesktopRuntime } from "@/lib/ai/server-config";
import { POST as automationsDraft } from "./routes/automations-draft";
import { POST as bot } from "./routes/bot";
import { POST as calendarFetch } from "./routes/calendar-fetch";
import { POST as chat } from "./routes/chat";
import { POST as chatgpt } from "./routes/chatgpt";
import { POST as models } from "./routes/models";
import { POST as opencode } from "./routes/opencode";
import { POST as pluginAi } from "./routes/plugin-ai";
import {
  GET as pluginsRegistry,
  picture as pluginsPicture,
  POST as pluginsBundle,
} from "./routes/plugins-registry";
import { POST as skillsFetch } from "./routes/skills-fetch";
import { POST as sourcesParse } from "./routes/sources-parse";
import { POST as studio } from "./routes/studio";
import { POST as studioSuggest } from "./routes/studio-suggest";
import { POST as storageOAuth } from "./routes/storage-oauth";
import { POST as storageS3 } from "./routes/storage-s3";
import { POST as voices } from "./routes/voices";
import { POST as whiteboardAi } from "./routes/whiteboard-ai";

/**
 * The app's API: stateless routes that take the user's keys in each request
 * and talk to the providers. The web server (`server/node.ts`), the Vite dev
 * server (`vite.config.ts`) and the desktop app's main process all serve it;
 * the desktop app passes `desktop: true`, which allows Sign in with ChatGPT.
 */
export function createApi({ desktop = false }: { desktop?: boolean } = {}) {
  setDesktopRuntime(desktop);
  const api = new Hono().basePath("/api");
  api.post("/automations/draft", (c) => automationsDraft(c.req.raw));
  api.post("/bot", (c) => bot(c.req.raw));
  api.post("/calendar/fetch", (c) => calendarFetch(c.req.raw));
  api.post("/chat", (c) => chat(c.req.raw));
  api.post("/chatgpt", (c) => chatgpt(c.req.raw));
  api.post("/models", (c) => models(c.req.raw));
  api.post("/opencode/detect", () => opencode());
  api.post("/plugins/ai", (c) => pluginAi(c.req.raw));
  api.get("/plugins/registry", (c) => pluginsRegistry(c.req.raw));
  api.post("/plugins/bundle", (c) => pluginsBundle(c.req.raw));
  api.get("/plugins/picture", (c) => pluginsPicture(c.req.raw));
  api.post("/skills/fetch", (c) => skillsFetch(c.req.raw));
  api.post("/sources/parse", (c) => sourcesParse(c.req.raw));
  api.post("/studio", (c) => studio(c.req.raw));
  api.post("/studio/suggest", (c) => studioSuggest(c.req.raw));
  api.post("/voices", (c) => voices(c.req.raw));
  api.post("/whiteboard/ai", (c) => whiteboardAi(c.req.raw));
  api.post("/storage/s3", (c) => storageS3(c.req.raw));
  api.post("/storage/oauth", (c) => storageOAuth(c.req.raw));
  api.notFound((c) => c.json({ error: "Not found." }, 404));
  return api;
}
