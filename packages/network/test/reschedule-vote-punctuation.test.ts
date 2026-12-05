// spec/meetingReschedule.md, "Story: Change the time only when everyone agrees"
import { describe, expect, test } from "vitest";
import { parseRescheduleCommand } from "../src/rescheduling.ts";

const REF = "abcdefghijklmnop";

describe("reschedule vote reply with final punctuation", () => {
  test("reads a YES vote that ends with a period", () => {
    expect(parseRescheduleCommand(`RESCHEDULE YES ${REF}.`)).toEqual({
      kind: "vote",
      accepted: true,
      ref: REF,
    });
  });

  test("reads a NO vote that ends with an exclamation mark", () => {
    expect(parseRescheduleCommand(`RESCHEDULE NO ${REF}!`)).toEqual({
      kind: "vote",
      accepted: false,
      ref: REF,
    });
  });

  test("still reads a bare vote with no punctuation", () => {
    expect(parseRescheduleCommand(`RESCHEDULE YES ${REF}`)).toEqual({
      kind: "vote",
      accepted: true,
      ref: REF,
    });
  });

  test("does not read a question as a vote", () => {
    expect(parseRescheduleCommand(`RESCHEDULE YES ${REF}?`)?.kind).not.toBe("vote");
  });
});
