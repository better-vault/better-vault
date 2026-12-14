import enAutomations from "@/locales/en/automations.json";
import enBot from "@/locales/en/bot.json";
import enChat from "@/locales/en/chat.json";
import enCommon from "@/locales/en/common.json";
import enHome from "@/locales/en/home.json";
import enNotes from "@/locales/en/notes.json";
import enSettings from "@/locales/en/settings.json";
import enSources from "@/locales/en/sources.json";
import enStudio from "@/locales/en/studio.json";
import enWorkspace from "@/locales/en/workspace.json";
import arAutomations from "@/locales/ar/automations.json";
import arBot from "@/locales/ar/bot.json";
import arChat from "@/locales/ar/chat.json";
import arCommon from "@/locales/ar/common.json";
import arHome from "@/locales/ar/home.json";
import arNotes from "@/locales/ar/notes.json";
import arSettings from "@/locales/ar/settings.json";
import arSources from "@/locales/ar/sources.json";
import arStudio from "@/locales/ar/studio.json";
import arWorkspace from "@/locales/ar/workspace.json";

/**
 * Every translation, bundled. English is the source of truth: other languages
 * must have the same keys (checked by `npm run i18n:check`).
 */
export const resources = {
  en: {
    common: enCommon,
    home: enHome,
    workspace: enWorkspace,
    studio: enStudio,
    notes: enNotes,
    settings: enSettings,
    chat: enChat,
    sources: enSources,
    bot: enBot,
    automations: enAutomations,
  },
  ar: {
    common: arCommon,
    home: arHome,
    workspace: arWorkspace,
    studio: arStudio,
    notes: arNotes,
    settings: arSettings,
    chat: arChat,
    sources: arSources,
    bot: arBot,
    automations: arAutomations,
  },
} as const;
