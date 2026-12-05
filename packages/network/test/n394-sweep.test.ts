import { describe, test } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { availabilityTags } from "../src/classify.ts";

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith(".jsonl")) out.push(p);
  }
  return out;
}
function strings(v: unknown, acc: string[]): void {
  if (typeof v === "string") acc.push(v);
  else if (Array.isArray(v)) v.forEach(x => strings(x, acc));
  else if (v && typeof v === "object") Object.values(v).forEach(x => strings(x, acc));
}

describe("n394 sweep", () => {
  test("availability corpus sweep", () => {
    const root = new URL("../../../evals", import.meta.url).pathname;
    const texts = new Set<string>();
    for (const file of walk(root)) {
      for (const line of readFileSync(file, "utf8").split("\n")) {
        if (!line.trim()) continue;
        try { const acc: string[] = []; strings(JSON.parse(line), acc); acc.forEach(t => texts.add(t)); } catch {}
      }
    }
    const START = Date.UTC(2026, 9, 13, 23);
    let printed = 0;
    for (const t of [...texts].sort()) {
      if (/\b(weekdays?|weekends?|weeknights?)\b/i.test(t) && /\bbut\b/i.test(t)) {
        console.log(`N394SWEEP ${JSON.stringify({ t, tags: availabilityTags(t, START, "America/Los_Angeles") })}`);
        printed++;
      }
    }
    console.log(`N394SWEEP_TOTAL corpus=${texts.size} printed=${printed}`);
  });
});
