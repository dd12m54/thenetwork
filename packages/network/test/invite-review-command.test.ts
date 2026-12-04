import { describe, expect, test } from "vitest";
import { inviteReviewCommand } from "../src/invitation.ts";

const reference = `mir_${"0123456789abcdef".repeat(2)}`;

describe("invite review command", () => {
  test("a check copied from the review prompt with its period still reads", () => {
    for (const text of [`CHECK INVITE ${reference}`, `CHECK INVITE ${reference}.`, `check invite ${reference.toUpperCase()}!`, `  Check invite ${reference}.  `]) {
      expect(inviteReviewCommand(text)).toBe(reference);
    }
  });

  test("only one final mark is read as the end", () => {
    expect(inviteReviewCommand(`CHECK INVITE ${reference}..`)).toBeUndefined();
    expect(inviteReviewCommand(`CHECK INVITE ${reference}?`)).toBeUndefined();
    expect(inviteReviewCommand(`CHECK INVITE ${reference}, thanks`)).toBeUndefined();
    expect(inviteReviewCommand(`please CHECK INVITE ${reference}`)).toBeUndefined();
    expect(inviteReviewCommand("CHECK INVITE mir_short")).toBeUndefined();
  });
});
