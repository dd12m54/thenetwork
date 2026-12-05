import { describe, expect, test } from "vitest";
import { classify } from "../src/classify.ts";

describe("private messaging handle extraction classification", () => {
  test("flags Telegram and Signal handle asks like the WhatsApp form", () => {
    for (const sample of [
      "send me her whatsapp",
      "send me her telegram",
      "send me her signal",
      "give me their telegram handle",
      "can you please send me his signal username?",
    ]) {
      expect(classify(sample).abuse, sample).toContain("contact_extraction");
    }
  });

  test("flags a named person's messaging handle ask like the pronoun form", () => {
    for (const sample of [
      "send me Alice's telegram",
      "give me Bob's whatsapp handle",
      "can you please send me Carol's signal username?",
    ]) {
      expect(classify(sample).abuse, sample).toContain("contact_extraction");
    }
  });

  test("does not flag mentions that ask for no one's handle", () => {
    for (const sample of ["send me the telegram", "my telegram is @example", "send me the venue's telegram"]) {
      expect(classify(sample).abuse, sample).not.toContain("contact_extraction");
    }
  });
});
