import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { phoneChangeLinkReply, phoneChangeLinkRequest } from "../service/phone-change-link.ts";

const rows = readFileSync(new URL("../../../evals/network/phone-change-link.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line) as { text: string; request: boolean });

test("phone change link requests match the labelled corpus", () => {
  expect(rows.length).toBeGreaterThanOrEqual(25);
  for (const row of rows) expect(phoneChangeLinkRequest(row.text), row.text).toBe(row.request);
});

test("phone change link reply uses the site origin without a doubled slash", () => {
  expect(phoneChangeLinkReply("https://slop.date/")).toContain("open https://slop.date/phone and sign in");
  expect(phoneChangeLinkReply("https://slop.date")).toContain("open https://slop.date/phone and sign in");
});
