import { describe, expect, test } from "vitest";
import { evaluate, lineMetrics } from "./ops.ts";

const fakeSql = (restricted: { action: string; at: Date }[], leak: { app_id: string; n: number }[]) =>
  (async (strings: TemplateStringsArray) =>
    strings.join(" ").includes("line_safety") ? restricted : leak) as never;

describe("lineMetrics duplicate restrictions", () => {
  test("a repeated action in another case is listed once at its earliest time", async () => {
    const metrics = await lineMetrics(fakeSql([
      { action: " Pause_Proactive ", at: new Date(1000) },
      { action: "pause_proactive", at: new Date(2000) },
      { action: " pause_proactive ", at: new Date(3000) },
      { action: "hold_new", at: new Date(Number.NaN) },
    ], [{ app_id: "slop", n: 2 }]));
    expect(metrics.restricted).toEqual([
      { action: "pause_proactive", since: 1000 },
      { action: "hold_new", since: Number.NaN },
    ]);
    expect(metrics.leakReview).toEqual({ slop: 2 });
  });

  test("distinct restrictions and leak counts keep their reading", async () => {
    const metrics = await lineMetrics(fakeSql([
      { action: "pause_proactive", at: new Date(1000) },
      { action: "hold_new", at: new Date(2000) },
    ], [{ app_id: "slop", n: 2 }, { app_id: "peon", n: 1 }]));
    expect(metrics.restricted).toEqual([
      { action: "pause_proactive", since: 1000 },
      { action: "hold_new", since: 2000 },
    ]);
    expect(metrics.leakReview).toEqual({ slop: 2, peon: 1 });
  });

  test("a restriction with an unreadable time still raises the line alert", () => {
    const alerts = evaluate(
      { networks: [], cost: { day: "2026-12-19", totalUsd: 0, byApp: {}, budgets: [] }, line: { restricted: [{ action: "hold_new", since: Number.NaN }], leakReview: {} } },
      { tickLateMs: 1, sendFailureRate: 1, sendFailureMin: 1, outboundBacklog: 1, reviewBacklog: 1, budgetWarnShare: 1 },
    );
    expect(alerts).toEqual([expect.objectContaining({ key: "line_safety", count: 1, text: expect.stringContaining('"hold_new" since an unknown time') })]);
  });
});
