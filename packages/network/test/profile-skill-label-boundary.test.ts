// spec/profileSkillLearning.md, "Story: Match me using skills I say I have"
import { describe, expect, test } from "vitest";
import { extractProfile } from "../src/classify.ts";

describe("taxonomy skill labels in profile text", () => {
  test("baseline: stated skills are learned", () => {
    expect(extractProfile("I am an ML engineer.").skills).toContain("ml_engineering");
    expect(extractProfile("I am a rated chess player.").skills).toContain("chess_strong");
    expect(extractProfile("I play bass.").skills).toContain("bass");
    expect(extractProfile("Senior product designer.").skills).toContain("design");
    expect(extractProfile("We are product designers.").skills).toContain("design");
    expect(extractProfile("I am an HTML engineer and an ML engineer.").skills).toContain("ml_engineering");
  });

  test("a label inside another word is not the member's skill", () => {
    expect(extractProfile("I am an HTML engineer.").skills).not.toContain("ml_engineering");
    expect(extractProfile("HTML engineer.").skills).not.toContain("ml_engineering");
    expect(extractProfile("I'm an unrated chess player.").skills).not.toContain("chess_strong");
    expect(extractProfile("I play bassoon.").skills).not.toContain("bass");
  });
});
