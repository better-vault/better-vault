import { describe, expect, it } from "vitest";
import { answerLanguageRule, chatSystemPrompt } from "./prompts";

describe("answerLanguageRule", () => {
  it("follows the question by default", () => {
    expect(answerLanguageRule()).toMatch(/language of the user's latest message/);
    expect(answerLanguageRule("auto")).toMatch(/language of the user's latest message/);
  });

  it("names the chosen language", () => {
    expect(answerLanguageRule("ar")).toMatch(/^Always write your answers in Arabic/);
  });

  it("ignores codes it doesn't offer", () => {
    expect(answerLanguageRule("xx-nope")).toMatch(/latest message/);
  });
});

describe("chatSystemPrompt", () => {
  it("puts the chosen language in the instructions", () => {
    expect(chatSystemPrompt("sources", [], { language: "fr" })).toMatch(/in French/);
  });
});
