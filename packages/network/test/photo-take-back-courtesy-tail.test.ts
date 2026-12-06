// spec/photoRelayItem.md, "A member who says not to send their photo ... takes it back"
import { expect, test } from "vitest";
import { readPhotoMessage, type ReaderContext } from "../service/photoReference.ts";

const ctx: ReaderContext = {
  photos: [
    { n: 1, id: "p1", addedAt: 1000, batch: "b1", label: null, sharedWith: ["maya"] },
    { n: 2, id: "p2", addedAt: 2000, batch: "b1", label: "beach", sharedWith: ["maya"] },
  ],
  now: 100000,
  timeZone: "America/New_York",
  threads: [{ threadId: "t1", recipientMemberId: "maya", firstName: "Maya" }],
  currentThreadId: "t1",
  draft: null,
};

test("baseline: split take-back without a courtesy tail withdraws the photo", () => {
  expect(readPhotoMessage("take photo 1 back", ctx)).toMatchObject({ kind: "take_back", numbers: [1] });
  expect(readPhotoMessage("take photo 1 back please", ctx)).toMatchObject({ kind: "take_back", numbers: [1] });
  expect(readPhotoMessage("take back photo 1", ctx)).toMatchObject({ kind: "take_back", numbers: [1] });
});

test("a split take-back with a courtesy tail still withdraws the photo", () => {
  expect(readPhotoMessage("take photo 1 back thanks", ctx)).toMatchObject({ kind: "take_back", numbers: [1] });
  expect(readPhotoMessage("take photo 1 back, thanks", ctx)).toMatchObject({ kind: "take_back", numbers: [1] });
  expect(readPhotoMessage("take photo 1 back pls", ctx)).toMatchObject({ kind: "take_back", numbers: [1] });
  expect(readPhotoMessage("take my photo back thanks", ctx).kind).toBe("take_back");
  expect(readPhotoMessage("take photo 1 back from Maya thanks", ctx)).toMatchObject({ kind: "take_back", threadId: "t1", numbers: [1] });
  expect(readPhotoMessage("take it back thanks", ctx).kind).toBe("take_back");
});

test("non-photo phrases with a courtesy tail withdraw nothing", () => {
  expect(readPhotoMessage("take 2 steps back thanks", ctx).kind).toBe("none");
  expect(readPhotoMessage("take back what I said thanks", ctx).kind).toBe("none");
  expect(readPhotoMessage("take one back thanks", ctx).kind).toBe("none");
  expect(readPhotoMessage("take photo 1 back from Jordan thanks", ctx).kind).toBe("none");
});
