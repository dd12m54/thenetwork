// A gig poster who texts a close command closes the gig: the read-back names the gig, the yes
// saves it closed, and no new people are contacted for it (spec/peonGig.md, gig lifecycle).
import { describe, expect, test } from "vitest";
import { gigFacts, isGigCommand, type GigPosting } from "../src/gigs.ts";
import { Mini } from "./mini.ts";

const person = (id: string, name: string) => ({
  id, name, age: 30, area: "Greenpoint", interests: ["climbing"], skills: ["belaying"],
  wants: [{ objective: "find a regular climbing partner", category: "hobby" as const }],
});

function world() {
  const gigs: GigPosting[] = [];
  let w: Mini;
  w = new Mini([person("mgr", "Morgan Lee")], {
    plans: false, hooks: { postings: true },
    onGigPosting: g => {
      gigs.push(g);
      const facts = gigFacts(g);
      const intentAt = w.intents.findIndex(i => i.id === facts.intent.id);
      if (intentAt >= 0) w.intents[intentAt] = facts.intent; else w.intents.push(facts.intent);
      for (const f of facts.facets) {
        const at = w.facets.findIndex(x => x.id === f.id);
        if (at >= 0) w.facets[at] = f; else w.facets.push(f);
      }
    },
  });
  const last = () => w.to("mgr").at(-1)?.body ?? "";
  return { w, gigs, last };
}

describe("gig close command", () => {
  test("a close text reads the gig back and the yes closes it", async () => {
    const { w, gigs, last } = world();
    await w.onboard("mgr");
    await w.say("mgr", "need a mover in Brooklyn $50/hr");
    expect(last()).toMatch(/Ready to post gig: mover/);
    await w.say("mgr", "yes");
    expect(last()).toMatch(/^Posted gig: mover\./);
    expect(gigs).toHaveLength(1);
    expect(gigs[0]).toMatchObject({ title: "mover", status: "active" });

    await w.say("mgr", "close my mover gig");
    expect(last()).toMatch(/Close your mover gig\?/);
    await w.say("mgr", "yes");
    expect(last()).toMatch(/^Closed gig: mover\./);
    expect(gigs.at(-1)).toMatchObject({ title: "mover", status: "closed" });
  });

  test("only a direct close text is a gig close command", () => {
    for (const direct of ["close my mover gig", "close my mover gig please", "take down the bartender gig.", "cancel my gig, thanks"]) {
      expect(isGigCommand(direct), direct).toBe(true);
    }
    for (const indirect of ["close my mover gig please don't", "close my mover gig if nobody replies", "close my mover gig tomorrow", "close my mover gig, don't close it yet"]) {
      expect(isGigCommand(indirect), indirect).toBe(false);
    }
  });

  test("a close text closes a gig whose window has already started", async () => {
    const { w, gigs, last } = world();
    await w.onboard("mgr");
    await w.say("mgr", "need a mover in Brooklyn $50/hr");
    await w.say("mgr", "yes");
    expect(gigs).toHaveLength(1);
    const HOUR = 60 * 60 * 1000;
    const now = w.clock.now();
    const windowStart = now + 3 * HOUR;
    const seeded = w.net.applyGigPosting({ ...gigs[0]!, windowStart, windowEnd: now + 5 * HOUR, updatedAt: now }, "mgr");
    expect(seeded.ok).toBe(true);
    w.clock.set(windowStart + 30 * 60 * 1000);

    await w.say("mgr", "close my mover gig");
    expect(last()).toMatch(/Close your mover gig\?/);
    await w.say("mgr", "yes");
    expect(last()).toMatch(/^Closed gig: mover\./);
    expect(gigs.at(-1)).toMatchObject({ title: "mover", status: "closed" });
  });

  test("a close text with no open gig says there is nothing to close", async () => {
    const { w, gigs, last } = world();
    await w.onboard("mgr");
    await w.say("mgr", "close my mover gig");
    expect(last()).toBe("You have no open gig posts.");
    expect(gigs).toHaveLength(0);
  });
});
