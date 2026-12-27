import { getToolName, isToolUIPart } from "ai";
import type { ChatMessage } from "@/lib/chat/types";
import { toTime } from "@/lib/calendar/entries";
import { botWriteTools, isBotTool, type BotToolInput } from "./tools";

/**
 * How a bot's turn is laid out: what it read becomes one line, a change it
 * wants to make a card, and several changes of one kind a single card with
 * one answer.
 */

export type ToolPart = Extract<ChatMessage["parts"][number], { toolCallId: string }>;

export type TurnBlock =
  | { kind: "text"; text: string }
  /** What it read or searched, in order, without text or a change in between. */
  | { kind: "steps"; parts: ToolPart[] }
  /** Changes of one kind that wait for an OK together; two or more. */
  | { kind: "requests"; parts: ToolPart[] }
  /** Everything else: one change, a file, a drawing, a task for another bot. */
  | { kind: "part"; part: ToolPart };

/** The parts of a message as blocks. `answering` are the changes just answered, which stand alone. */
export function turnBlocks(
  parts: ChatMessage["parts"],
  answering: ReadonlySet<string> = new Set(),
): TurnBlock[] {
  const blocks: TurnBlock[] = [];
  for (const part of parts) {
    const last = blocks.at(-1);
    if (part.type === "text") {
      if (!part.text.trim()) continue;
      if (last?.kind === "text") last.text += `\n\n${part.text}`;
      else blocks.push({ kind: "text", text: part.text });
      continue;
    }
    if (!isToolUIPart(part)) continue;
    const name = getToolName(part);
    if (isBotTool(name) && !botWriteTools.has(name) && name !== "ask_bot") {
      if (last?.kind === "steps") last.parts.push(part);
      else blocks.push({ kind: "steps", parts: [part] });
      continue;
    }
    const waits = (each: ToolPart) =>
      each.state === "input-available" && !answering.has(each.toolCallId);
    if (isBotTool(name) && name !== "create_file" && botWriteTools.has(name) && waits(part)) {
      if (last?.kind === "requests" && getToolName(last.parts[0]) === name) {
        last.parts.push(part);
        continue;
      }
      if (last?.kind === "part" && getToolName(last.part) === name && waits(last.part)) {
        blocks[blocks.length - 1] = { kind: "requests", parts: [last.part, part] };
        continue;
      }
    }
    blocks.push({ kind: "part", part });
  }
  return blocks;
}

/** What a tool returned, when it ran: its answer, or `{ error }`. */
export function outputOf(part: ToolPart): Record<string, unknown> | null {
  if (part.state === "output-error") return { error: part.errorText };
  if (part.state !== "output-available") return null;
  return (part.output && typeof part.output === "object" ? part.output : {}) as Record<
    string,
    unknown
  >;
}

/** How many different sources, notes and skills these steps read. */
export function readTotals(parts: readonly ToolPart[]) {
  const sources = new Set<unknown>();
  const notes = new Set<unknown>();
  const skills = new Set<unknown>();
  for (const part of parts) {
    const output = outputOf(part);
    if (!output || "error" in output) continue;
    const name = getToolName(part);
    if (name === "read_source") sources.add(output.id);
    else if (name === "search_sources" && Array.isArray(output))
      for (const passage of output as { sourceId: string }[]) sources.add(passage.sourceId);
    else if (name === "read_note") notes.add(output.id);
    else if (name === "read_skill") skills.add(output.name);
  }
  return { sources: sources.size, notes: notes.size, skills: skills.size };
}

/** An event's first and last moment, as `calendarEntry` will save it; null when it can't be read. */
export function eventSpan({ start, end }: Partial<BotToolInput<"add_calendar_event">>) {
  if (!start) return null;
  const allDay = /^\d{4}-\d{2}-\d{2}$/.test(start);
  const from = toTime(start);
  const to = end ? toTime(end) : allDay ? from : from + 60 * 60 * 1000;
  if (Number.isNaN(from)) return null;
  return { from: new Date(from), to: new Date(Number.isNaN(to) || to < from ? from : to), allDay };
}

/** How many lines of writing a text has, blank ones aside. */
export const lineCount = (text: string) => text.split("\n").filter((line) => line.trim()).length;
