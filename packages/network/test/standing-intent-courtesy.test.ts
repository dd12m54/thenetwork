import { expect, test } from "vitest";
import { standingIntentCommand } from "../src/standing-intents.ts";
import { Mini } from "./mini.ts";
import { holdEveryItem } from "../../engine/src/reviewJudge.ts";

const climber = { id: "a", name: "Alice Able", age: 30, interests: ["climbing"] };
const belayer = { id: "b", name: "Boris Bell", age: 32, interests: ["climbing"], skills: ["climbing_belay"], shareable: true };

test("a polite pause text pauses the standing request it names", async () => {
  const x = new Mini([climber, belayer], { inlineJudge: holdEveryItem.inline, onboardingRequests: false });
  await x.onboard("a", "b");
  await x.say("a", "Find me a climbing partner.");
  const request = x.net.exportState().requests.at(-1)!;
  const oppId = request.oppId!;
  await x.net.tick(x.clock.now());
  expect(x.net.review(oppId, "approve", { reviewer: "sim_staff" })).toBe(true);
  expect(await x.runUntil(() => x.probed("a"))).toBe(true);
  await x.say("a", "Yes, that works for me.");
  expect(await x.runUntil(() => x.probed("b"))).toBe(true);
  await x.until(22);
  await x.say("b", "No, thanks.");
  expect(x.net.exportState().opps.find(o => o.id === oppId)!.stage).toBe("closed");

  const list = standingIntentCommand("what am I looking for")!;
  expect(x.net.manageStandingIntents("a", list, true, "list-1").kind).toBe("reply");
  const pause = standingIntentCommand("pause 1 please");
  expect(pause).toEqual({ kind: "PauseIntent", target: { kind: "position", position: 1 } });
  expect(x.net.manageStandingIntents("a", pause!, true, "pause-1").kind).toBe("reply");
  const after = x.net.exportState().requests.find(r => r.id === request.id)!;
  expect(after).toMatchObject({ withdrawn: true, closed: true });
});

test("polite standing commands read like their plain forms", () => {
  expect(standingIntentCommand("please pause 1")).toEqual({ kind: "PauseIntent", target: { kind: "position", position: 1 } });
  expect(standingIntentCommand("resume 1, thanks")).toEqual({ kind: "ResumeIntent", target: { kind: "position", position: 1 } });
  expect(standingIntentCommand("close 1 thank you")).toEqual({ kind: "CloseIntent", target: { kind: "position", position: 1 } });
  expect(standingIntentCommand("undo please")).toEqual({ kind: "UndoIntent" });
  expect(standingIntentCommand("keep please")).toEqual({ kind: "KeepIntent", target: { kind: "pending" } });
  expect(standingIntentCommand("pause 1")).toEqual({ kind: "PauseIntent", target: { kind: "position", position: 1 } });
  expect(standingIntentCommand("thanks")).toBeUndefined();
  expect(standingIntentCommand("please")).toBeUndefined();
  expect(standingIntentCommand("she said pause 1 please")).toBeUndefined();
  expect(standingIntentCommand("pause please")).toBeUndefined();
});
