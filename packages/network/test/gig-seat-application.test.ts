import { expect, test } from "vitest";
import { DAY, HOUR, SimClock, type Facet, type Intent, type Member, type MemberId, type Presence, type SimMessage, type SimMeta } from "@thenetwork/core";
import { businessSeats } from "@thenetwork/engine";
import type { NetworkContext } from "@thenetwork/sim";
import { holdEveryItem } from "../../engine/src/reviewJudge.ts";
import { APPS } from "../../platform/src/apps.ts";
import { ConsentNetwork, type NetworkOptions } from "../src/network.ts";
import { gigFacts, type GigPosting } from "../src/gigs.ts";
import { appWiring } from "../service/packs.ts";

const START = Date.UTC(2026, 9, 5, 17);
const prefs = () => ({ categoriesOptIn: ["professional" as const], quietHours: [22, 8] as [number, number], romanceOptIn: false, formats: ["one_to_one" as const], maxTravelMinutes: 45, onlyWhenAsked: false });

class GigWorld {
  readonly clock = new SimClock(START);
  readonly sent: { t: number; to: MemberId; body: string; meta: SimMeta }[] = [];
  readonly logs: { kind: string; detail: Record<string, unknown> }[] = [];
  readonly meetings: { proposalId: string; participants: MemberId[] }[] = [];
  readonly members: Member[] = [];
  readonly facets: Facet[] = [];
  readonly intents: Intent[] = [];
  readonly presence: Presence[] = [];
  readonly net: ConsentNetwork;
  private seq = 0;

  constructor() {
    const w = appWiring("peon");
    const opts: NetworkOptions = {
      app: APPS.peon, seed: 7, inlineJudge: holdEveryItem.inline, reviewSlaHours: 120, maxNewPerDay: 20,
      matchingEnabled: true, plans: false, pack: w.pack!, hooks: w.hooks!, engine: w.engine!,
    };
    this.net = new ConsentNetwork(opts);
    this.net.init(this.ctx());
  }

  private ctx(): NetworkContext {
    return {
      clock: this.clock,
      send: (memberId, body, o) => {
        const t = this.clock.now();
        this.sent.push({ t, to: memberId, body, meta: o?.meta ?? {} });
        return { id: `o${++this.seq}`, ts: t, direction: "outbound", channel: "sms", from: "network", to: memberId, memberId, body, status: "delivered", meta: o?.meta } satisfies SimMessage;
      },
      snapshot: () => businessSeats({ now: this.clock.now(), members: [...this.members], facets: [...this.facets], intents: [...this.intents], presence: [...this.presence], edges: [], recentProposals: [] }),
      recordProposal: () => {},
      recordMeeting: m => { this.meetings.push({ proposalId: m.proposalId, participants: [...m.participants] }); return `mt${this.meetings.length}`; },
      recordBlock: () => {},
      log: (kind, detail) => { this.logs.push({ kind, detail }); },
    };
  }

  add(id: MemberId, name: string, age: number) {
    const now = this.clock.now();
    this.members.push({ id, name, homeCity: "nyc", state: "normal", joinedAt: now - 10 * DAY, age, unansweredProactive: 0, prefs: prefs() });
    this.presence.push({ memberId: id, city: "nyc", type: "home", areas: ["Williamsburg"] });
  }

  addGig() {
    const now = this.clock.now();
    const gig: GigPosting = {
      id: "gp-354", ownerId: "poster", title: "Event photography in Brooklyn", category: "photography",
      rateUnit: "hourly", rateMinCents: 6000, rateMaxCents: 8000, mode: "onsite", area: "brooklyn", city: "nyc",
      skills: ["event_photo"], slots: 1, windowStart: now + 2 * DAY, windowEnd: now + 5 * DAY,
      turnaround: "this_week", status: "active", createdAt: now - HOUR, updatedAt: now - HOUR,
    };
    const facts = gigFacts(gig);
    this.intents.push(facts.intent);
    this.facets.push(...facts.facets);
  }

  addWorkerSearch(id: MemberId) {
    const now = this.clock.now();
    const f = (fid: string, kind: Facet["kind"], value: string, tags: string[], scope: Facet["scope"] = "matchable") =>
      this.facets.push({ id: `${id}-${fid}`, memberId: id, kind, value, tags, scope, provenance: "said", confidence: 0.95, validFrom: now - DAY, source: "chat", confirmedByMember: true, app: "peon" });
    f("ent", "fact", "Gig worker", ["peon:entity:gig_worker"]);
    f("pref", "preference", "Photo gigs", ["peon:gig_cat:photography", "peon:mode:onsite", "peon:area:brooklyn", "peon:gig_floor:hourly:5000", `peon:gig_window:${now}-${now + 6 * DAY}`]);
    f("sk", "skill", "event_photo", ["peon:skill:event_photo:3"], "shareable");
    this.intents.push({ id: `${id}-gi`, memberId: id, app: "peon", objective: "Find gig work", category: "professional", details: "peon:gig_search", horizonDays: 30, status: "active", createdAt: now - DAY });
  }

  async say(id: MemberId, body: string) {
    await this.net.onInbound({ id: `i${++this.seq}`, memberId: id, body, ts: this.clock.now(), channel: "sms" });
    this.clock.advance(60_000);
  }

  async onboard(...ids: MemberId[]) {
    for (const id of ids) for (const text of ["hi!", "Work, mostly.", "Weekday evenings.", "One-on-one is good."]) await this.say(id, text);
  }

  async run(ms: number) {
    const end = this.clock.now() + ms;
    while (this.clock.now() + HOUR <= end) { this.clock.advance(HOUR); await this.net.tick(this.clock.now()); }
  }

  async runUntil(done: () => boolean, max = 3 * DAY) {
    const end = this.clock.now() + max;
    while (!done() && this.clock.now() + HOUR <= end) await this.run(HOUR);
    return done();
  }

  to(id: MemberId) { return this.sent.filter(s => s.to === id); }
  opp(id: string) { return this.net.exportState().opps.find(o => o.id === id); }
  probedFor(id: MemberId, oppId: string) {
    const m = this.net.memberList().find(x => x.id === id);
    return m?.awaiting?.kind === "probe" && m.awaiting.oppId === oppId;
  }
}

test("a gig worker's yes shows the poster the gig they applied to", async () => {
  const w = new GigWorld();
  w.add("poster", "Pat Poster", 34);
  w.add("worker", "Wren Worker", 29);
  await w.onboard("poster", "worker");
  w.addGig();
  w.addWorkerSearch("worker");

  expect(await w.runUntil(() => w.net.reviewQueue().length > 0)).toBe(true);
  const item = w.net.reviewQueue()[0]!;
  expect(w.opp(item.oppId)?.seat?.id).toBe("gig:gp-354");
  expect(w.net.review(item.oppId, "approve", { reviewer: "test_staff" })).toBe(true);

  expect(await w.runUntil(() => w.probedFor("worker", item.oppId))).toBe(true);
  const workerProbe = w.to("worker").find(s => s.meta.type === "probe")?.body ?? "";
  expect(workerProbe).toContain("Event photography in Brooklyn");
  expect(workerProbe).toContain("$60-$80/hr");

  await w.say("worker", "yes");
  expect(await w.runUntil(() => w.probedFor("poster", item.oppId))).toBe(true);
  const posterProbe = w.to("poster").find(s => s.meta.type === "probe")?.body ?? "";
  expect(posterProbe).toContain("Event photography in Brooklyn");
  expect(posterProbe).not.toContain("a role gig");
}, 120_000);
