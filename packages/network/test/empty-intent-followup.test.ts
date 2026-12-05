import { expect, test } from "vitest";
import { DAY } from "@thenetwork/core";
import { emptyIntentDeliveryKey, storedEmptyIntentCurrent } from "../src/network.ts";
import { Mini, START } from "./mini.ts";

// spec/emptyIntentFollowup.md, "Explain an empty search after its configured wait" and
// "A pending follow-up uses current permission and the same live statement"
const solo = { id: "a", name: "Alice Able", age: 30, interests: ["climbing"], wants: [{ objective: "find climbing partners", category: "hobby" as const }] };

const followups = (x: Mini) => x.sent.filter(s => s.to === "a" && s.body.includes("Show me public events"));

test("an unmatched intent younger than the wait gets no follow-up", async () => {
  const x = new Mini([solo], { plans: false, growth: false });
  x.verify("a");
  await x.onboard("a");
  x.intents[0]!.createdAt = START - 5 * DAY;
  await x.run(3 * DAY);
  expect(followups(x)).toHaveLength(0);
});

test("an unmatched intent past the wait gets one follow-up and no repeat", async () => {
  const x = new Mini([solo], { plans: false, growth: false });
  x.verify("a");
  await x.onboard("a");
  x.intents[0]!.createdAt = START - 11 * DAY;
  await x.run(4 * DAY);
  expect(followups(x)).toHaveLength(1);
  expect(followups(x)[0]!.body).not.toContain("find climbing partners");
  await x.run(2 * DAY);
  expect(followups(x)).toHaveLength(1);
});

test("the stored follow-up check expires after the search day and follows the statement", async () => {
  const x = new Mini([solo], { plans: false, growth: false });
  x.verify("a");
  await x.onboard("a");
  const statedAt = START - 11 * DAY;
  const now = START + 3 * DAY;
  const state = x.net.exportState();
  const member = state.members.find(m => m.id === "a")!;
  member.awaiting = undefined;
  member.openAskAt = undefined;
  member.askAt = undefined;
  member.outbound = 0;
  member.lastInbound = statedAt;
  member.joinedAt = statedAt;
  const storedIntents = [{ id: "a:want:0", objective: "find climbing partners", category: "hobby" as const, status: "active" as const, createdAt: statedAt, horizonDays: 60 }];
  const prefs = { categoriesOptIn: ["hobby"], onlyWhenAsked: false };
  const key = emptyIntentDeliveryKey("a", "a:want:0", statedAt, "2026-10-08");
  expect(storedEmptyIntentCurrent(state, "a", key, now, "2026-10-08", storedIntents, prefs)).toBe(true);
  expect(storedEmptyIntentCurrent(state, "a", key, now + DAY, "2026-10-09", storedIntents, prefs)).toBe(false);
  const replaced = [{ ...storedIntents[0]!, createdAt: START - 2 * DAY }];
  expect(storedEmptyIntentCurrent(state, "a", key, now, "2026-10-08", replaced, prefs)).toBe(false);
  expect(storedEmptyIntentCurrent(state, "a", key, now, "2026-10-08", storedIntents, { categoriesOptIn: [], onlyWhenAsked: false })).toBe(false);
});
