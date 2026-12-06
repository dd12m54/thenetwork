import { describe, expect, test } from "vitest";
import { mutualMarkets } from "../src/packs/dating/geo.ts";
import { SLOP_DEFAULT_OPTIONS } from "../src/packs/dating/options.ts";
import { slopProfiles } from "../src/packs/dating/profile.ts";
import { cellMiles, cellOfZip } from "../src/packs/dating/zips.ts";
import { baseMember, emptyInput, facet } from "../src/testkit.ts";

function pair(zipA: string, zipB: string, milesA: number | undefined, milesB: number | undefined, homeB = "nyc") {
  const input = emptyInput();
  const mk = (id: string, zip: string, miles: number | undefined, home: string) => {
    input.members.push(baseMember(id, { homeCity: home as never, prefs: { romanceOptIn: true, categoriesOptIn: ["romance"] } }));
    const tags = [`slop:zip:${zip}`];
    if (miles !== undefined) tags.push(`slop:max_miles:${miles}`);
    input.facets.push(facet(id, 0, "preference", "Private dating preferences", tags, "agent_private"));
  };
  mk("a", zipA, milesA, "nyc");
  mk("b", zipB, milesB, homeB);
  const profiles = slopProfiles(input);
  return mutualMarkets(profiles.get("a")!, profiles.get("b")!, SLOP_DEFAULT_OPTIONS, ["nyc", "sf", "la", "chicago", "miami"]);
}

const d = cellMiles(cellOfZip("10001"), cellOfZip("10034"));
const margin = SLOP_DEFAULT_OPTIONS.radiusMargin;

describe("dating radius mutual markets (spec/datingRadius.md)", () => {
  test("distance plus margin equal to both limits is allowed", () => {
    expect(d).toBeGreaterThan(0);
    const out = pair("10001", "10034", d + margin, d + margin);
    expect(out.map(x => x.market)).toEqual(["nyc"]);
  });

  test("a fractional excess over one limit is not rounded away", () => {
    const out = pair("10001", "10034", d + margin, d + margin - 0.01);
    expect(out).toEqual([]);
  });

  test("a market only one member dates in supplies no meeting market", () => {
    const out = pair("10001", "94103", 500, 500, "sf");
    expect(out).toEqual([]);
  });

  test("an unknown limit supplies no meeting market", () => {
    const out = pair("10001", "10034", undefined, 500);
    expect(out).toEqual([]);
  });
});
