import { describe, expect, it } from "vitest";
import { botColorKeys } from "@/lib/bot/colors";
import { botLook, faceItems, headItems, neckItems } from "@/lib/bot/look";
import { paint, plain, ramps } from "./parts";
import { frame, moment, parts, poses, rest, SIZE, type Mood } from "./pose";

const moods = Object.keys(poses) as Mood[];
const plainLook = botLook({ color: "chart-3" });
const drawn = (name: string) => name in plain || name in paint;

describe("the character's parts", () => {
  it("has a drawing for every item and shades for every colour", () => {
    for (const head of headItems) if (head !== "none") expect(drawn(`head-${head}`)).toBe(true);
    for (const face of faceItems) if (face !== "none") expect(drawn(`face-${face}`)).toBe(true);
    for (const neck of neckItems) if (neck !== "none") expect(drawn(`neck-${neck}`)).toBe(true);
    for (const color of botColorKeys) expect(ramps[color].split(" ").length).toBeGreaterThan(8);
  });

  it("keeps every part inside the drawing", () => {
    for (const [, , width, height, left, top] of [
      ...Object.values(plain),
      ...Object.values(paint),
    ]) {
      expect(left).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(left + width).toBeLessThanOrEqual(SIZE);
      expect(top + height).toBeLessThanOrEqual(SIZE);
    }
  });

  it("puts the hat over the face, and the lifted arms in front", () => {
    const look = { ...plainLook, head: "crown", face: "blush", neck: "tie" } as const;
    const list = parts(look, "thinking");
    expect(list.body).toEqual(["body-thinking", "neck-tie"]);
    expect(list.head).toEqual(["head", "eyes-open", "face-blush", "head-crown"]);
    expect(list.front).toEqual(["front-thinking"]);
  });

  it("changes the eyes with the mood, a blink and what is worn", () => {
    const eyes = (mood: Mood, face = "none", blink = false) =>
      parts({ ...plainLook, face } as typeof plainLook, mood, blink).head[1];
    expect(eyes("idle")).toBe("eyes-open");
    expect(eyes("idle", "none", true)).toBe("eyes-blink");
    expect(eyes("happy")).toBe("eyes-happy");
    expect(eyes("idle", "star-glasses")).toBe("eyes-small");
    expect(eyes("idle", "sunglasses")).toBe("face-sunglasses");
  });
});

describe("the character's movement", () => {
  it("stays near its mood's pose", () => {
    for (const mood of moods)
      for (let time = 0; time < 20; time += 0.1) {
        const at = moment(mood, time);
        expect(Math.abs(at.lean - rest(mood).lean)).toBeLessThanOrEqual(poses[mood].sway);
        expect(Math.abs(at.dy - rest(mood).dy)).toBeLessThanOrEqual(poses[mood].rise);
      }
  });

  it("never blinks while happy", () => {
    for (let time = 0; time < 20; time += 0.05) expect(moment("happy", time).blink).toBe(false);
  });

  it("shows only the face where it is small", () => {
    expect(frame(plainLook, 18).size).toBeLessThan(frame(plainLook, 96).size);
  });
});
