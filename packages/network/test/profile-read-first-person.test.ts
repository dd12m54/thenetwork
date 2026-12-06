// spec/savedProfileRead.md, "Story: Read my saved profile"
import { describe, expect, test } from "vitest";
import { profileReadRequest } from "../service/profile-read.ts";

describe("saved profile read first-person forms", () => {
  test("baseline read forms still read", () => {
    expect(profileReadRequest("show me my profile")?.decision.intent).toBe("OwnRead");
    expect(profileReadRequest("check my profile")).toBeDefined();
    expect(profileReadRequest("what's on my profile")).toBeDefined();
  });

  test("first-person explicit read forms read", () => {
    expect(profileReadRequest("let me see my profile")?.decision.intent).toBe("OwnRead");
    expect(profileReadRequest("i want to see my profile")?.decision.intent).toBe("OwnRead");
    expect(profileReadRequest("i'd like to see my profile")?.decision.intent).toBe("OwnRead");
    expect(profileReadRequest("let me check my Friends profile")?.decision.intent).toBe("NamedRead");
  });

  test("non-read and other-profile forms stay out of OwnRead", () => {
    expect(profileReadRequest("let me see his profile")?.decision.intent).toBe("OtherProfile");
    expect(profileReadRequest("i want to change my profile")).toBeUndefined();
    expect(profileReadRequest("i want to see a movie")).toBeUndefined();
    expect(profileReadRequest("did you say let me see my profile")).toBeUndefined();
    expect(profileReadRequest("i want to see my profile and change my job")).toBeUndefined();
  });
});
