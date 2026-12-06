import { secondsOf } from "@/lib/sources/youtube";

/**
 * Follow-along for YouTube transcripts: which words are being spoken at a
 * moment of the video.
 *
 * A transcript is stored as paragraphs that start with a [mm:ss] mark (see
 * `transcriptText` in youtube.ts), not as the captions' own cues, so the time
 * of each phrase inside a paragraph is estimated: the paragraph's time, from
 * its mark to the next paragraph's, is shared between its phrases by their
 * length. Speech is even enough over a few seconds for this to follow along
 * well, and it works for every transcript already saved.
 */

/** Speaking pace used for the last paragraph, which has no next mark to end at. */
const CHARS_PER_SECOND = 15;
/** Phrases longer than this many words are cut, so captions without punctuation still move. */
const PHRASE_WORDS = 12;

const MARK = /^\[((?:\d+:)?\d{1,2}:\d{2})\]\s*/;

export interface Phrase {
  text: string;
  /** Seconds into the video. */
  start: number;
  end: number;
}

export interface TimedParagraph {
  /** The mark as written ("4:05"), or null for a paragraph without one. */
  mark: string | null;
  start: number | null;
  /** The paragraph's text after its mark, in phrases that keep every character. */
  phrases: Phrase[];
  /** The text after its mark, for a paragraph whose time is unknown. */
  text: string;
}

/** The start of every marked paragraph in a transcript, in order. */
export function paragraphStarts(transcript: string): number[] {
  const starts: number[] = [];
  for (const paragraph of transcript.split(/\n{2,}/)) {
    const match = MARK.exec(paragraph.trim());
    const seconds = match ? secondsOf(match[1]) : null;
    if (seconds !== null) starts.push(seconds);
  }
  return starts.sort((a, b) => a - b);
}

/** A paragraph's text cut into phrases at sentence ends and every few words; joined, they give the text back. */
export function splitPhrases(text: string): string[] {
  const sentences = text.match(/[^.!?…]+(?:[.!?…]+["')\]]*)?\s*/g) ?? [text];
  const out: string[] = [];
  for (const sentence of sentences) {
    const words = sentence.match(/\S+\s*/g) ?? [];
    for (let at = 0; at < words.length; at += PHRASE_WORDS) {
      // Fold a short tail into the phrase before it, so no phrase flashes by.
      const tail = words.length - (at + PHRASE_WORDS);
      const take = tail > 0 && tail < 4 ? words.length - at : PHRASE_WORDS;
      out.push(words.slice(at, at + take).join(""));
      if (take !== PHRASE_WORDS) break;
    }
  }
  return out.filter((phrase) => phrase !== "");
}

/**
 * The paragraphs of a passage with an estimated time for each phrase.
 * `starts` are all the paragraph starts of the whole transcript (from
 * `paragraphStarts`), so a paragraph at the end of a passage still ends where
 * the next passage begins.
 */
export function timeParagraphs(passage: string, starts: readonly number[]): TimedParagraph[] {
  return passage
    .split(/\n{2,}/)
    .filter((paragraph) => paragraph.trim())
    .map((paragraph) => {
      const match = MARK.exec(paragraph);
      const start = match ? secondsOf(match[1]) : null;
      const text = match ? paragraph.slice(match[0].length) : paragraph;
      if (start === null) return { mark: null, start: null, phrases: [], text };
      const next = starts.find((s) => s > start);
      const end = next ?? start + Math.max(text.length / CHARS_PER_SECOND, 1);
      const pieces = splitPhrases(text);
      const total = pieces.reduce((sum, piece) => sum + piece.trim().length, 0) || 1;
      let at = start;
      const phrases = pieces.map((piece) => {
        const length = ((end - start) * piece.trim().length) / total;
        const phrase = { text: piece, start: at, end: at + length };
        at += length;
        return phrase;
      });
      return { mark: match?.[1] ?? null, start, phrases, text };
    });
}

/** Whether a phrase is being spoken at `time` (seconds). */
export const isSpoken = (phrase: Phrase, time: number | null) =>
  time !== null && time >= phrase.start && time < phrase.end;
