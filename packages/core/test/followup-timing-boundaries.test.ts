// network-373 discriminator: post-meeting follow-up arrival time.
// Basis: spec/meetupCoordination.md "Schedule follow-ups outside quiet hours":
// daytime endings (7..16) follow up two hours later the same day preserving
// the ending minute; early endings (0..6) follow up at 9:30 AM same day;
// evening endings (> 16) follow up at 9:30 AM the next day.
import { describe, expect, test } from "vitest";
import { fromLocal, localParts } from "../src/time.ts";
import { computeFollowupTimestamp } from "../src/venues.ts";

const tz = "America/New_York";

describe("follow-up arrival time boundaries", () => {
  test("every ending hour/minute lands on the spec slot, after the end, inside safe hours", () => {
    for (let hour = 0; hour < 24; hour++) {
      for (const minute of [0, 30, 59]) {
        const end = fromLocal(2026, 10, 14, hour + minute / 60, tz);
        const f = computeFollowupTimestamp(end, tz, false);
        const p = localParts(f.scheduledAt, tz);
        expect(f.scheduledAt).toBeGreaterThan(end);
        expect(p.hour).toBeGreaterThanOrEqual(9);
        expect(p.hour).toBeLessThan(20);
        if (hour > 16) {
          expect(f.nextDay).toBe(true);
          expect(p).toMatchObject({ day: 15, hour: 9, minute: 30 });
        } else if (hour < 7) {
          expect(f.nextDay).toBe(false);
          expect(p).toMatchObject({ day: 14, hour: 9, minute: 30 });
        } else {
          expect(f.nextDay).toBe(false);
          expect(p).toMatchObject({ day: 14, hour: hour + 2, minute });
        }
      }
    }
  });

  test("evening endings across DST transitions still land at 9:30 next morning", () => {
    const springEnd = fromLocal(2026, 3, 7, 19, tz);
    const spring = computeFollowupTimestamp(springEnd, tz, false);
    expect(localParts(spring.scheduledAt, tz)).toMatchObject({ month: 3, day: 8, hour: 9, minute: 30 });

    const fallEnd = fromLocal(2026, 10, 31, 19, tz);
    const fall = computeFollowupTimestamp(fallEnd, tz, false);
    expect(localParts(fall.scheduledAt, tz)).toMatchObject({ month: 11, day: 1, hour: 9, minute: 30 });

    const gapDayEnd = fromLocal(2026, 3, 8, 1.5, tz);
    const gapDay = computeFollowupTimestamp(gapDayEnd, tz, false);
    expect(localParts(gapDay.scheduledAt, tz)).toMatchObject({ month: 3, day: 8, hour: 9, minute: 30 });
  });
});
