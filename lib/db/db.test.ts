import "fake-indexeddb/auto";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { deleteAllData, exportBackup, importBackup } from "./backup";
import type { Backend } from "./backend";
import { createDexieBackend } from "./dexie-backend";
import { loadBlob, saveBlob } from "./blobs";
import { ancestors, createFolder, deleteFolder, moveFolder } from "./folders";
import { createNotebook, deleteNotebook, updateNotebook } from "./notebooks";
import { createOutput, deleteOutput, markInterruptedOutputs } from "./outputs";
import { asBackend, createSqliteStore, schemaVersion } from "./sqlite/store";
import { setStoreForTests, store } from "./store";
import { conversationTitle } from "@/lib/chat/title";
import {
  deleteConversation,
  latestConversation,
  loadChat,
  renameConversation,
  saveChat,
} from "./messages";
import {
  activeModel,
  availableModels,
  defaultSettings,
  getSettings,
  isProviderReady,
  updateProvider,
} from "./settings";
import { createNote, renameNote, saveNoteBody } from "./notes";
import { recentWork } from "./recent";
import { deleteVaultFile, listFiles, loadVaultFile, saveVaultFile } from "./files";
import { createSkill, deleteSkill, saveSkill } from "./skills";
import { installPlugin, listPlugins, removePlugin, setPluginEnabled } from "./plugins";
import {
  addRun,
  createAutomation,
  deleteAutomation,
  listAutomations,
  markChecked,
  patchRun,
  updateAutomation,
  KEPT_RUNS,
} from "./automations";
import { parsePluginBundle } from "@/lib/plugins/manifest";
import {
  createBot,
  deleteBot,
  listBots,
  loadBotThread,
  resetBotSeedingForTests,
  saveBotThread,
  seedBotsOnce,
  updateBot,
} from "./bots";
import { addSource, attachImages, deleteSource, getChunks } from "./sources";
import {
  DEFAULT_VAULT,
  createVault,
  deleteVault,
  listVaults,
  updateVault,
  vaultOf,
} from "./vaults";

const userMessage = (id: string, text = id) => ({
  id,
  role: "user" as const,
  parts: [{ type: "text" as const, text }],
});

/**
 * The same tests run on each store: IndexedDB for the web app and SQLite for
 * the desktop app. A change to `lib/db` must pass on both.
 */
const backends: [string, () => Backend][] = [
  ["IndexedDB", () => createDexieBackend()],
  ["SQLite", () => asBackend(createSqliteStore(new DatabaseSync(":memory:")))],
];

describe.each(backends)("%s store", (name, create) => {
  /** Conversation ids differ per store: a deleted one is remembered for the page's life. */
  const id = (base: string) => `${name}-${base}`;

  beforeEach(async () => {
    setStoreForTests(create());
    await deleteAllData();
    await store().clearSettings();
  });

  describe("sources", () => {
    it("stores normalised text and its passages", async () => {
      const notebookId = await createNotebook("Test");
      const source = await addSource({
        notebookId,
        title: "Notes",
        kind: "text",
        text: "First paragraph.\r\n\r\n\r\nSecond   paragraph.",
      });
      expect(source.text).toBe("First paragraph.\n\nSecond paragraph.");
      expect(source.selected).toBe(true);
      const chunks = await getChunks([source.id]);
      expect(chunks).toHaveLength(1);
      expect(chunks[0].text).toBe(source.text);
    });

    it("refuses empty sources", async () => {
      const notebookId = await createNotebook("Test");
      await expect(
        addSource({ notebookId, title: "x", kind: "text", text: "  " }),
      ).rejects.toThrow();
    });
  });

  describe("notebooks", () => {
    it("deletes a notebook with everything in it", async () => {
      const notebookId = await createNotebook("Test");
      await addSource({ notebookId, title: "a", kind: "text", text: "hello" });
      await saveChat({ id: id("c1"), notebookId }, [
        { id: "m1", role: "user", parts: [{ type: "text", text: "hi" }] },
      ]);
      await deleteNotebook(notebookId);
      expect(await store().count("sources")).toBe(0);
      expect(await store().count("chunks")).toBe(0);
      expect(await store().count("messages")).toBe(0);
      expect(await store().count("conversations")).toBe(0);
      expect(await store().count("notebooks")).toBe(0);
    });

    it("keeps an icon, a colour and a folder", async () => {
      const folderId = await createFolder("Biology", null);
      const notebookId = await createNotebook("Cells", { icon: "dna", color: "chart-2", folderId });
      expect(await store().getNotebook(notebookId)).toMatchObject({
        icon: "dna",
        color: "chart-2",
        folderId,
      });
      await updateNotebook(notebookId, { folderId: null });
      expect((await store().getNotebook(notebookId))?.folderId ?? null).toBeNull();
    });
  });

  describe("folders", () => {
    it("moves what a deleted folder held up a level", async () => {
      const school = await createFolder("School", null);
      const biology = await createFolder("Biology", school);
      const genetics = await createFolder("Genetics", biology);
      const notebookId = await createNotebook("Cells", { folderId: biology });
      await deleteFolder(biology);
      const folders = await store().listFolders();
      expect(folders.map((folder) => folder.name).sort()).toEqual(["Genetics", "School"]);
      expect(folders.find((folder) => folder.id === genetics)?.parentId).toBe(school);
      expect((await store().getNotebook(notebookId))?.folderId).toBe(school);
    });

    it("never moves a folder into itself", async () => {
      const a = await createFolder("A", null);
      const b = await createFolder("B", a);
      await moveFolder(a, b, await store().listFolders());
      expect((await store().listFolders()).find((folder) => folder.id === a)?.parentId).toBeNull();
      expect(ancestors(b, await store().listFolders()).map((folder) => folder.name)).toEqual([
        "A",
        "B",
      ]);
    });
  });

  describe("files", () => {
    it("keeps bytes and deletes them with their output and notebook", async () => {
      const notebookId = await createNotebook("Audio");
      const outputId = await createOutput({
        notebookId,
        toolId: "audio-overview",
        title: "A",
        options: {},
        sourceIds: [],
        model: { provider: "openai", modelId: "m" },
      });
      const kept = await saveBlob({
        notebookId,
        outputId,
        mime: "audio/mpeg",
        data: new Uint8Array([1, 2, 3]),
      });
      const loose = await saveBlob({ notebookId, mime: "audio/mpeg", data: new Uint8Array([4]) });
      const blob = await loadBlob(kept);
      expect(blob?.type).toBe("audio/mpeg");
      expect([...new Uint8Array(await blob!.arrayBuffer())]).toEqual([1, 2, 3]);
      await deleteOutput(outputId);
      expect(await loadBlob(kept)).toBeNull();
      expect(await loadBlob(loose)).not.toBeNull();
      await deleteNotebook(notebookId);
      expect(await store().count("blobs")).toBe(0);
    });
  });

  describe("vault files", () => {
    it("keeps loose files, moves them out of a deleted folder and round-trips backups", async () => {
      const vaultId = await createVault({ name: "Work", color: "chart-2" });
      const folderId = await createFolder("Reports", null, undefined, vaultId);
      const file = await saveVaultFile(new Blob(["hello"], { type: "text/plain" }), {
        name: "hello.txt",
        vaultId,
        folderId,
        createdBy: "ai",
      });
      expect(file.size).toBe(5);
      const bytes = await loadVaultFile(file);
      expect(await bytes!.text()).toBe("hello");

      await deleteFolder(folderId);
      const [moved] = await listFiles();
      expect(moved.folderId).toBeUndefined();

      const backup = await exportBackup();
      await deleteVaultFile(file.id);
      expect(await store().count("files")).toBe(0);
      expect(await store().count("blobs")).toBe(0);

      await importBackup(JSON.parse(JSON.stringify(backup)));
      const [restored] = await listFiles();
      expect(restored.name).toBe("hello.txt");
      expect(await (await loadVaultFile(restored))!.text()).toBe("hello");

      await deleteVault(vaultId);
      expect(await store().count("files")).toBe(0);
    });
  });

  describe("vaults", () => {
    it("has a default vault for everything made before vaults", async () => {
      const vaults = await listVaults();
      expect(vaults.map((vault) => vault.id)).toEqual([DEFAULT_VAULT]);
      const notebookId = await createNotebook("Old");
      expect(vaultOf((await store().getNotebook(notebookId))!)).toBe(DEFAULT_VAULT);
    });

    it("keeps vaults in order, renames them and deletes one with what is in it", async () => {
      const work = await createVault({ name: "Work", color: "chart-2" });
      await updateVault(DEFAULT_VAULT, { name: "Home" });
      expect((await listVaults()).map((vault) => vault.name)).toEqual(["Home", "Work"]);
      const kept = await createNotebook("Kept");
      const gone = await createNotebook("Gone", { vaultId: work });
      await addSource({ notebookId: gone, title: "a", kind: "text", text: "hello" });
      await createFolder("Projects", null, undefined, work);
      await deleteVault(work);
      expect((await listVaults()).map((vault) => vault.id)).toEqual([DEFAULT_VAULT]);
      expect((await store().listNotebooks()).map((notebook) => notebook.id)).toEqual([kept]);
      expect(await store().count("folders")).toBe(0);
      expect(await store().count("sources")).toBe(0);
      await deleteVault(DEFAULT_VAULT);
      expect(await listVaults()).toHaveLength(1);
    });

    it("round-trips vaults in a backup", async () => {
      const work = await createVault({ name: "Work" });
      await createNotebook("In work", { vaultId: work });
      const backup = JSON.parse(JSON.stringify(await exportBackup()));
      await deleteAllData();
      await importBackup(backup);
      expect((await listVaults()).map((vault) => vault.name)).toEqual(["", "Work"]);
      expect((await store().listNotebooks())[0].vaultId).toBe(work);
    });
  });

  describe("calendar", () => {
    it("replaces the calendar on save and keeps it in backups", async () => {
      const first = {
        id: "a",
        title: "Exam",
        start: "2026-11-10T09:00:00+01:00",
        end: "2026-11-10T11:00:00+01:00",
      };
      const second = {
        id: "b",
        title: "Holiday",
        allDay: true,
        start: "2026-12-24",
        end: "2026-12-27",
      };
      await store().saveCalendar([first, second]);
      await store().saveCalendar([second]);
      expect((await store().listCalendar()).map((entry) => entry.id)).toEqual(["b"]);
      const backup = JSON.parse(JSON.stringify(await exportBackup()));
      await deleteAllData();
      expect(await store().listCalendar()).toEqual([]);
      await importBackup(backup);
      expect(await store().listCalendar()).toEqual([second]);
    });
  });

  describe("bots", () => {
    const look = { color: "chart-1", head: "crown" };

    it("keeps bots in roster order with their threads", async () => {
      const chief = await createBot({
        name: "Chief",
        title: "Runs things",
        instructions: "",
        avatar: look,
        canDelegate: true,
      });
      const helper = await createBot({
        name: "Helper",
        title: "Helps",
        instructions: "",
        avatar: look,
      });
      expect((await listBots()).map((bot) => bot.name)).toEqual(["Chief", "Helper"]);
      await saveBotThread(helper.id, [
        userMessage("a", "First"),
        userMessage("b", "**Second** one"),
      ]);
      expect((await loadBotThread(helper.id)).map((m) => m.id)).toEqual(["a", "b"]);
      expect((await store().getBot(helper.id))?.preview).toBe("Second one");
      await saveBotThread(helper.id, [userMessage("c")]);
      expect((await loadBotThread(helper.id)).map((m) => m.id)).toEqual(["c"]);
      await updateBot(chief.id, {
        name: "Chief of Staff",
        model: { provider: "openai", modelId: "x" },
      });
      await updateBot(chief.id, { model: undefined });
      const saved = await store().getBot(chief.id);
      expect(saved?.name).toBe("Chief of Staff");
      expect(saved && "model" in saved).toBe(false);
      await deleteBot(helper.id);
      expect(await store().count("botMessages")).toBe(0);
      expect((await listBots()).map((bot) => bot.id)).toEqual([chief.id]);
      // A run finishing after the delete does not bring the bot back.
      await saveBotThread(helper.id, [userMessage("late")]);
      expect(await store().count("bots")).toBe(1);
    });

    it("seeds starter bots once, and keeps bots in backups", async () => {
      resetBotSeedingForTests();
      const starters = () => [{ name: "Starter", title: "", instructions: "Hi", avatar: look }];
      await seedBotsOnce(starters);
      expect((await listBots()).map((bot) => bot.name)).toEqual(["Starter"]);
      const [starter] = await listBots();
      await saveBotThread(starter.id, [userMessage("a", "Hello")]);
      const backup = JSON.parse(JSON.stringify(await exportBackup()));
      await deleteAllData();
      resetBotSeedingForTests();
      await seedBotsOnce(starters);
      expect(await store().count("bots")).toBe(0);
      await importBackup(backup);
      expect((await listBots()).map((bot) => bot.name)).toEqual(["Starter"]);
      expect((await loadBotThread(starter.id)).map((m) => m.id)).toEqual(["a"]);
    });
  });

  describe("notes", () => {
    it("reads links and tags on save and renames links everywhere", async () => {
      const work = await createVault({ name: "Work" });
      const plan = await createNote({ vaultId: DEFAULT_VAULT, title: "Plan" });
      const log = await createNote({
        vaultId: DEFAULT_VAULT,
        title: "Log",
        body: "See [[Plan#Goals|goals]] and #daily",
      });
      const elsewhere = await createNote({ vaultId: work, title: "Elsewhere", body: "![[Plan]]" });
      expect((await store().getNote(log.id))?.links).toEqual([
        { kind: "note", target: "Plan", heading: "Goals", alias: "goals", embed: false },
      ]);
      expect((await store().getNote(log.id))?.tags).toEqual(["daily"]);

      expect(await renameNote(plan.id, "Roadmap")).toBe("Roadmap");
      expect((await store().getNote(log.id))?.body).toBe("See [[Roadmap#Goals|goals]] and #daily");
      expect((await store().getNote(elsewhere.id))?.body).toBe("![[Roadmap]]");

      // A second "Untitled" in the same vault gets a number; another vault may reuse it.
      const a = await createNote({ vaultId: DEFAULT_VAULT });
      const b = await createNote({ vaultId: DEFAULT_VAULT });
      const c = await createNote({ vaultId: work });
      expect([a.title, b.title, c.title]).toEqual(["Untitled", "Untitled 1", "Untitled"]);
    });

    it("finds what was worked on last: a chat, a note and a result", async () => {
      const id = await createNotebook("Biology");
      const quiet = await createNotebook("Quiet");
      const notebooks = await store().listNotebooks();
      expect((await recentWork(notebooks, null)).map((item) => item.kind)).toEqual([
        "notebook",
        "notebook",
      ]);
      const say = (role: "user" | "assistant", text: string) =>
        ({ id: role, role, parts: [{ type: "text", text }] }) as never;
      await saveChat({ id: "c", notebookId: id }, [
        say("user", "Why?"),
        say("assistant", "**Because** [1]."),
      ]);
      const cells = await createNote({ vaultId: DEFAULT_VAULT, title: "Cells" });
      await createNote({ vaultId: DEFAULT_VAULT, title: "Energy", body: "See [[Cells]]." });
      const work = await recentWork(await store().listNotebooks(), DEFAULT_VAULT, 4);
      expect(work.map((item) => item.kind).sort()).toEqual(["chat", "note", "note", "notebook"]);
      expect(work.find((item) => item.kind === "chat")).toMatchObject({
        title: "Biology",
        question: "Why?",
        answer: "Because.",
      });
      expect(work.find((item) => item.id === cells.id)).toMatchObject({ linked: ["Energy"] });
      expect(work.at(-1)).toMatchObject({ id: quiet });
      expect(await recentWork([], "another-vault")).toEqual([]);
    });

    it("preserves the creator, tracks the last editor and round-trips authors", async () => {
      const legacy = await createNote({ vaultId: DEFAULT_VAULT });
      const note = await createNote({ vaultId: DEFAULT_VAULT, createdBy: "Claude Code" });
      expect(await store().getNote(note.id)).toMatchObject({
        createdBy: "Claude Code",
        updatedBy: "Claude Code",
      });
      await saveNoteBody(note.id, "Updated by a bot", "bot-id");
      const backup = JSON.parse(JSON.stringify(await exportBackup()));
      await deleteAllData();
      await importBackup(backup);
      expect(await store().getNote(note.id)).toMatchObject({
        createdBy: "Claude Code",
        updatedBy: "bot-id",
      });
      expect((await store().getNote(legacy.id))?.createdBy).toBeUndefined();
      await saveNoteBody(note.id, "Updated by the person");
      expect((await store().getNote(note.id))?.createdBy).toBe("Claude Code");
      expect((await store().getNote(note.id))?.updatedBy).toBeUndefined();
    });

    it("saves bodies, deletes notes with their vault and keeps them in backups", async () => {
      const work = await createVault({ name: "Work" });
      const kept = await createNote({ vaultId: DEFAULT_VAULT, title: "Kept" });
      await createNote({ vaultId: work, title: "Gone" });
      await saveNoteBody(kept.id, "---\naliases: [K]\n---\nText #tag");
      expect((await store().getNote(kept.id))?.aliases).toEqual(["K"]);

      const backup = JSON.parse(JSON.stringify(await exportBackup()));
      await deleteVault(work);
      expect((await store().listNotes()).map((note) => note.title)).toEqual(["Kept"]);
      await deleteAllData();
      expect(await store().count("notes")).toBe(0);
      await importBackup(backup);
      expect((await store().listNotes()).map((note) => note.title).sort()).toEqual([
        "Gone",
        "Kept",
      ]);
    });
  });

  describe("skills", () => {
    it("keeps names unique in a vault, saves edits and round-trips backups", async () => {
      const one = await createSkill(DEFAULT_VAULT, {
        name: "Write Summaries",
        description: "How to summarise",
        body: "Be brief.",
      });
      const two = await createSkill(DEFAULT_VAULT, {
        name: "write summaries",
        description: "",
        body: "",
      });
      expect([one.name, two.name]).toEqual(["write-summaries", "write-summaries-2"]);
      await saveSkill(two.id, { body: "Use bullets." }, "Claude Code");
      const saved = await store().getSkill(two.id);
      expect([saved?.body, saved?.updatedBy]).toEqual(["Use bullets.", "Claude Code"]);

      const backup = JSON.parse(JSON.stringify(await exportBackup()));
      await deleteSkill(one.id);
      await deleteAllData();
      await importBackup(backup);
      expect((await store().listSkills()).map((skill) => skill.name).sort()).toEqual([
        "write-summaries",
        "write-summaries-2",
      ]);
    });
  });

  describe("automations", () => {
    const quiz = {
      name: "Sunday quiz",
      trigger: { kind: "schedule" as const, days: [0], time: "19:00" },
      tool: "quiz" as const,
      options: { amount: "standard", difficulty: "medium" },
      focus: "",
      notebooks: [],
      scope: "new" as const,
      askFirst: false,
    };

    it("keeps its runs, newest first, and only the latest few", async () => {
      const automation = await createAutomation(quiz);
      expect([automation.enabled, automation.runs]).toEqual([true, []]);
      for (let at = 0; at < KEPT_RUNS + 2; at += 1)
        await addRun(automation.id, {
          at,
          status: "done",
          notebookId: "n",
          sourceIds: [],
          reason: `run ${at}`,
        });
      let [saved] = await listAutomations();
      expect(saved.runs).toHaveLength(KEPT_RUNS);
      expect(saved.runs[0].reason).toBe(`run ${KEPT_RUNS + 1}`);

      await patchRun(automation.id, saved.runs[0].id, { status: "failed", error: "No key" });
      [saved] = await listAutomations();
      expect([saved.runs[0].status, saved.runs[0].error]).toEqual(["failed", "No key"]);
    });

    it("starts from now when turned back on, and never moves its clock back", async () => {
      const automation = await createAutomation({ ...quiz, enabled: false });
      await markChecked(automation.id, automation.checkedAt + 1000);
      await markChecked(automation.id, automation.checkedAt);
      let [saved] = await listAutomations();
      expect(saved.checkedAt).toBe(automation.checkedAt + 1000);

      await updateAutomation(automation.id, { enabled: true, name: "Quiz" });
      [saved] = await listAutomations();
      expect([saved.enabled, saved.name]).toEqual([true, "Quiz"]);
      expect(saved.checkedAt).toBeGreaterThanOrEqual(automation.checkedAt);
    });

    it("comes back paused from a backup, and is deleted with the rest", async () => {
      await createAutomation(quiz);
      const backup = await exportBackup();
      expect(backup.automations).toHaveLength(1);
      await deleteAllData();
      expect(await listAutomations()).toEqual([]);
      await importBackup(JSON.parse(JSON.stringify(backup)));
      const [restored] = await listAutomations();
      expect([restored.name, restored.enabled]).toEqual(["Sunday quiz", false]);

      await deleteAutomation(restored.id);
      expect(await store().count("automations")).toBe(0);
    });
  });

  describe("plugins", () => {
    const bundle = (permissions: string[]) => {
      const parsed = parsePluginBundle({
        manifest: {
          manifestVersion: 1,
          id: "notebook-stats",
          name: "Notebook stats",
          version: "1.0.0",
          permissions,
          contributes: { panels: [{ id: "stats", title: "Stats", slot: "studio" }] },
        },
        files: { "index.html": "<p>Hi</p>" },
      });
      if (!parsed.ok) throw new Error(parsed.error);
      return parsed.bundle;
    };

    it("installs turned off, keeps grants on updates, and comes back off from a backup", async () => {
      const installed = await installPlugin(bundle(["read:notebooks"]), "Claude Code");
      expect([installed.enabled, installed.updatedBy]).toEqual([false, "Claude Code"]);

      await setPluginEnabled("notebook-stats", true, ["read:notebooks", "write:notes"]);
      let [plugin] = await listPlugins();
      // Only what the manifest asks for can be granted.
      expect([plugin.enabled, plugin.granted]).toEqual([true, ["read:notebooks"]]);

      // The same permissions: it stays on.
      await installPlugin(bundle(["read:notebooks"]));
      [plugin] = await listPlugins();
      expect(plugin.enabled).toBe(true);

      // Asking for more turns it off until the user allows it.
      await installPlugin(bundle(["read:notebooks", "read:notes"]));
      [plugin] = await listPlugins();
      expect([plugin.enabled, plugin.granted]).toEqual([false, ["read:notebooks"]]);

      await setPluginEnabled("notebook-stats", true, ["read:notebooks", "read:notes"]);
      const backup = JSON.parse(JSON.stringify(await exportBackup()));
      await deleteAllData();
      expect(await listPlugins()).toEqual([]);
      await importBackup(backup);
      [plugin] = await listPlugins();
      expect([plugin.id, plugin.enabled, plugin.granted]).toEqual(["notebook-stats", false, []]);

      await removePlugin("notebook-stats");
      expect(await listPlugins()).toEqual([]);
    });

    it("drops plugins from a backup that don't pass the checks", async () => {
      const backup = JSON.parse(JSON.stringify(await exportBackup()));
      backup.plugins = [{ id: "bad", manifest: { id: "Bad Id" }, files: {} }];
      await importBackup(backup);
      expect(await listPlugins()).toEqual([]);
    });
  });

  describe("search", () => {
    it("lists the sources and outputs of every notebook", async () => {
      const a = await createNotebook("A");
      const b = await createNotebook("B");
      await addSource({ notebookId: a, title: "one", kind: "text", text: "first" });
      await addSource({ notebookId: b, title: "two", kind: "text", text: "second" });
      await createOutput({
        notebookId: b,
        toolId: "report",
        title: "Report",
        options: {},
        sourceIds: [],
        model: { provider: "openai", modelId: "m" },
      });
      expect((await store().listAllSources()).map((source) => source.title).sort()).toEqual([
        "one",
        "two",
      ]);
      expect((await store().listAllOutputs()).map((output) => output.title)).toEqual(["Report"]);
    });
  });

  describe("source pictures", () => {
    it("keeps a PDF's pictures with its source and deletes them with it", async () => {
      const notebookId = await createNotebook("Pictures");
      const source = await addSource({
        notebookId,
        title: "Paper",
        kind: "pdf",
        text: "Page one.",
      });
      await attachImages(source, [
        { mime: "image/webp", data: new Uint8Array([7, 8]), width: 10, height: 20, at: 9 },
      ]);
      const saved = await store().getSource(source.id);
      expect(saved?.images).toHaveLength(1);
      expect(saved?.images?.[0]).toMatchObject({ at: 9, width: 10, height: 20 });
      const blob = await loadBlob(saved!.images![0].blobId);
      expect(blob?.type).toBe("image/webp");
      await deleteSource(source.id);
      expect(await store().count("blobs")).toBe(0);
    });
  });

  describe("chat", () => {
    it("keeps message order", async () => {
      const notebookId = await createNotebook("Test");
      await saveChat(
        { id: id("c1"), notebookId },
        ["a", "b", "c"].map((id) => userMessage(id)),
      );
      expect((await loadChat(id("c1"))).map((m) => m.id)).toEqual(["a", "b", "c"]);
    });

    it("keeps conversations apart, titled by their first question", async () => {
      const notebookId = await createNotebook("Test");
      await saveChat({ id: id("c1"), notebookId }, [userMessage("a", "What is a  cache?")]);
      await saveChat({ id: id("c2"), notebookId }, [userMessage("b", "Summarise the key ideas")]);
      expect((await loadChat(id("c1"))).map((m) => m.id)).toEqual(["a"]);
      expect((await store().getConversation(id("c1")))?.title).toBe("What is a cache?");
      expect((await latestConversation(notebookId))?.id).toBe(id("c2"));
    });

    it("keeps a renamed title when the chat goes on, and deletes a conversation", async () => {
      const notebookId = await createNotebook("Test");
      await saveChat({ id: id("c1"), notebookId }, [userMessage("a", "First")]);
      await renameConversation(id("c1"), "  Mine ");
      await saveChat({ id: id("c1"), notebookId }, [
        userMessage("a", "First"),
        userMessage("b", "Second"),
      ]);
      expect((await store().getConversation(id("c1")))?.title).toBe("Mine");
      await deleteConversation(id("c1"));
      expect(await store().count("conversations")).toBe(0);
      expect(await store().count("messages")).toBe(0);
    });
  });

  describe("conversation titles", () => {
    it("shortens long questions at a word", () => {
      const title = conversationTitle([userMessage("a", "word ".repeat(40))]);
      expect(title.length).toBeLessThanOrEqual(73);
      expect(title.endsWith("…")).toBe(true);
    });

    it("is empty without a question", () => {
      expect(conversationTitle([])).toBe("");
    });
  });

  describe("outputs", () => {
    it("marks abandoned generations as interrupted", async () => {
      const notebookId = await createNotebook("Test");
      const model = { provider: "openai" as const, modelId: "m" };
      const running = await createOutput({
        notebookId,
        toolId: "quiz",
        title: "Q",
        options: {},
        sourceIds: [],
        model,
      });
      const stale = await createOutput({
        notebookId,
        toolId: "quiz",
        title: "Q",
        options: {},
        sourceIds: [],
        model,
      });
      await markInterruptedOutputs(new Set([running]), "interrupted");
      expect((await store().getOutput(running))?.status).toBe("generating");
      expect((await store().getOutput(stale))?.status).toBe("error");
    });
  });

  describe("backup", () => {
    it("round-trips notebooks and rebuilds passages, without settings", async () => {
      const notebookId = await createNotebook("Kept");
      await addSource({ notebookId, title: "a", kind: "text", text: "hello world" });
      await updateProvider("openai", { enabled: true, apiKey: "secret" });
      const backup = await exportBackup();
      expect(JSON.stringify(backup)).not.toContain("secret");
      await deleteAllData();
      expect(await importBackup(JSON.parse(JSON.stringify(backup)))).toBe(1);
      expect((await store().listNotebooks())[0].title).toBe("Kept");
      expect(await store().count("chunks")).toBe(1);
    });

    it("round-trips conversations", async () => {
      const notebookId = await createNotebook("Kept");
      await saveChat({ id: id("backup-c"), notebookId }, [userMessage("a", "Hello there")]);
      const backup = await exportBackup();
      expect(backup.format).toBe(10);
      await deleteAllData();
      await importBackup(JSON.parse(JSON.stringify(backup)));
      expect((await store().getConversation(id("backup-c")))?.title).toBe("Hello there");
      expect((await loadChat(id("backup-c"))).map((m) => m.id)).toEqual(["a"]);
    });

    it("imports a format 1 backup, turning each notebook's chat into a conversation", async () => {
      await importBackup({
        app: "better-vault",
        format: 1,
        exportedAt: 1,
        notebooks: [{ id: "n1", title: "Old", createdAt: 1, updatedAt: 1 }],
        sources: [],
        messages: [
          { id: "n1:a", notebookId: "n1", createdAt: 5, message: userMessage("a", "Old question") },
        ],
        outputs: [],
      });
      expect((await store().getConversation("n1"))?.title).toBe("Old question");
      expect((await loadChat("n1")).map((m) => m.id)).toEqual(["a"]);
    });

    it("round-trips folders and files", async () => {
      const folderId = await createFolder("School", null);
      const notebookId = await createNotebook("Kept", { folderId });
      const blobId = await saveBlob({
        notebookId,
        mime: "audio/mpeg",
        data: new Uint8Array([7, 8, 9]),
      });
      const backup = await exportBackup();
      await deleteAllData();
      await importBackup(JSON.parse(JSON.stringify(backup)));
      expect((await store().listFolders())[0].name).toBe("School");
      expect((await store().getNotebook(notebookId))?.folderId).toBe(folderId);
      const blob = await loadBlob(blobId);
      expect([...new Uint8Array(await blob!.arrayBuffer())]).toEqual([7, 8, 9]);
    });

    it("imports a format 2 backup, with no folders or files", async () => {
      await importBackup({
        app: "better-vault",
        format: 2,
        exportedAt: 1,
        notebooks: [{ id: "n2", title: "Two", createdAt: 1, updatedAt: 1 }],
        sources: [],
        conversations: [],
        messages: [],
        outputs: [],
      });
      expect((await store().listNotebooks()).map((notebook) => notebook.title)).toEqual(["Two"]);
      expect(await store().count("folders")).toBe(0);
    });

    it("rejects files that are not backups", async () => {
      await expect(importBackup({ hello: 1 })).rejects.toThrow("invalid-backup");
    });
  });

  describe("settings", () => {
    it("starts with no provider ready", async () => {
      const settings = await getSettings();
      expect(availableModels(settings)).toEqual([]);
      expect(activeModel(settings)).toBeNull();
    });

    it("needs a key for cloud providers and an address for local ones", () => {
      const settings = defaultSettings();
      settings.providers.anthropic.enabled = true;
      expect(isProviderReady(settings, "anthropic")).toBe(false);
      settings.providers.anthropic.apiKey = "k";
      expect(isProviderReady(settings, "anthropic")).toBe(true);
      settings.providers.ollama.enabled = true;
      expect(isProviderReady(settings, "ollama")).toBe(true);
    });

    it("falls back to the first available model when the chosen one is gone", () => {
      const settings = defaultSettings();
      settings.providers.anthropic = {
        ...settings.providers.anthropic,
        enabled: true,
        apiKey: "k",
        models: ["x", "y"],
      };
      settings.model = { provider: "openai", modelId: "gone" };
      expect(activeModel(settings)).toEqual({ provider: "anthropic", modelId: "x" });
      settings.model = { provider: "anthropic", modelId: "y" };
      expect(activeModel(settings)).toEqual({ provider: "anthropic", modelId: "y" });
    });
  });
});

describe("version 2 upgrade", () => {
  it("cleans sources and passages saved before text cleaning, keeping their ids", async () => {
    const { default: Dexie } = await import("dexie");
    const name = "better-vault-upgrade-test";
    const old = new Dexie(name);
    old.version(1).stores({
      notebooks: "id, updatedAt",
      sources: "id, notebookId, createdAt",
      chunks: "id, notebookId, sourceId, [sourceId+index]",
      messages: "id, notebookId, [notebookId+createdAt]",
      outputs: "id, notebookId, status, [notebookId+createdAt]",
      settings: "key",
    });
    await old.open();
    await old.table("sources").add({
      id: "s1",
      notebookId: "n1",
      title: "PDF",
      kind: "pdf",
      text: "Q What CO5?",
      charCount: 18,
      selected: true,
      createdAt: 1,
    });
    await old
      .table("chunks")
      .add({ id: "s1:0", notebookId: "n1", sourceId: "s1", index: 0, text: "Q What CO5?" });
    old.close();

    const { BetterVaultDatabase } = await import("./database");
    const upgraded = new BetterVaultDatabase(name);
    const source = await upgraded.sources.get("s1");
    const chunk = await upgraded.chunks.get("s1:0");
    expect(source?.text).toBe("Q What CO5?");
    expect(source?.charCount).toBe("Q What CO5?".length);
    expect(chunk?.text).toBe("Q What CO5?");
    upgraded.close();
    await Dexie.delete(name);
  });
});

describe("version 3 upgrade", () => {
  it("turns each notebook's chat into its first conversation", async () => {
    const { default: Dexie } = await import("dexie");
    const name = "better-vault-upgrade-3-test";
    const old = new Dexie(name);
    old.version(2).stores({
      notebooks: "id, updatedAt",
      sources: "id, notebookId, createdAt",
      chunks: "id, notebookId, sourceId, [sourceId+index]",
      messages: "id, notebookId, [notebookId+createdAt]",
      outputs: "id, notebookId, status, [notebookId+createdAt]",
      settings: "key",
    });
    await old.open();
    await old.table("messages").bulkAdd([
      {
        id: "n1:a",
        notebookId: "n1",
        createdAt: 10,
        message: userMessage("a", "Why is the sky blue?"),
      },
      {
        id: "n1:b",
        notebookId: "n1",
        createdAt: 11,
        message: { id: "b", role: "assistant", parts: [] },
      },
    ]);
    await old.table("sources").add({
      id: "s1",
      notebookId: "n1",
      title: "PDF",
      kind: "pdf",
      text: "Contents\n Course outcome",
      charCount: 25,
      selected: true,
      createdAt: 1,
    });
    old.close();

    const { BetterVaultDatabase } = await import("./database");
    const upgraded = new BetterVaultDatabase(name);
    const conversation = await upgraded.conversations.get("n1");
    expect(conversation).toMatchObject({
      notebookId: "n1",
      title: "Why is the sky blue?",
      createdAt: 10,
      updatedAt: 11,
    });
    expect((await upgraded.messages.toArray()).map((row) => row.conversationId)).toEqual([
      "n1",
      "n1",
    ]);
    expect((await upgraded.sources.get("s1"))?.text).toBe("Contents\nCourse outcome");
    upgraded.close();
    await Dexie.delete(name);
  });
});

describe("version 4 upgrade", () => {
  it("keeps notebooks and adds folders and files", async () => {
    const { default: Dexie } = await import("dexie");
    const name = "better-vault-upgrade-4-test";
    const old = new Dexie(name);
    old.version(3).stores({
      notebooks: "id, updatedAt",
      sources: "id, notebookId, createdAt",
      chunks: "id, notebookId, sourceId, [sourceId+index]",
      messages: "id, notebookId, conversationId, [conversationId+createdAt]",
      conversations: "id, notebookId, [notebookId+updatedAt]",
      outputs: "id, notebookId, status, [notebookId+createdAt]",
      settings: "key",
    });
    await old.open();
    await old.table("notebooks").add({ id: "n1", title: "Old", createdAt: 1, updatedAt: 1 });
    old.close();

    const { BetterVaultDatabase } = await import("./database");
    const upgraded = new BetterVaultDatabase(name);
    expect((await upgraded.notebooks.get("n1"))?.title).toBe("Old");
    await upgraded.folders.add({
      id: "f1",
      name: "School",
      parentId: null,
      createdAt: 1,
      updatedAt: 1,
    });
    expect(await upgraded.folders.where("parentId").equals("x").count()).toBe(0);
    expect(await upgraded.blobs.count()).toBe(0);
    upgraded.close();
  });
});

describe("SQLite migration 2", () => {
  it("adds folders and files to a database made by an older version", () => {
    const db = new DatabaseSync(":memory:");
    db.exec(`
      CREATE TABLE notebooks (id TEXT PRIMARY KEY, updated_at REAL NOT NULL, doc TEXT NOT NULL);
      CREATE TABLE sources (id TEXT PRIMARY KEY, notebook_id TEXT NOT NULL, created_at REAL NOT NULL, doc TEXT NOT NULL);
      CREATE TABLE chunks (id TEXT PRIMARY KEY, notebook_id TEXT NOT NULL, source_id TEXT NOT NULL, idx INTEGER NOT NULL, doc TEXT NOT NULL);
      CREATE TABLE conversations (id TEXT PRIMARY KEY, notebook_id TEXT NOT NULL, updated_at REAL NOT NULL, doc TEXT NOT NULL);
      CREATE TABLE messages (id TEXT PRIMARY KEY, notebook_id TEXT NOT NULL, conversation_id TEXT NOT NULL, created_at REAL NOT NULL, doc TEXT NOT NULL);
      CREATE TABLE outputs (id TEXT PRIMARY KEY, notebook_id TEXT NOT NULL, status TEXT NOT NULL, created_at REAL NOT NULL, doc TEXT NOT NULL);
      CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      PRAGMA user_version = 1;
    `);
    db.prepare("INSERT INTO notebooks (id, updated_at, doc) VALUES (?, ?, ?)").run(
      "n1",
      1,
      JSON.stringify({ id: "n1", title: "Old", createdAt: 1, updatedAt: 1 }),
    );
    const sqlite = createSqliteStore(db);
    expect(sqlite.listNotebooks().map((notebook) => notebook.title)).toEqual(["Old"]);
    expect(sqlite.listFolders()).toEqual([]);
    expect((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version).toBe(
      schemaVersion,
    );
  });
});
