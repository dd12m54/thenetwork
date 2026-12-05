// spec/homeHelpConsent.md, "A response belongs to the recipient of a delivered notice".
import { expect, test } from "vitest";
import { boundedHomeHelpConsentCommand, homeHelpPlanCode } from "../service/bounded-home-help-consent-command.ts";

const id = "7a457330-6b92-49b3-a7bd-2156f9801fac";
const code = homeHelpPlanCode(id);

test("a decline command that ends with a period records the decline", () => {
  expect(boundedHomeHelpConsentCommand(`NO HOME HELP ${code} 2.`)).toEqual({
    kind: "answer", id, revision: 2, decision: "decline",
  });
});

test("a decline command that ends with an exclamation mark records the decline", () => {
  expect(boundedHomeHelpConsentCommand(`NO HOME HELP ${code} 2!`)).toEqual({
    kind: "answer", id, revision: 2, decision: "decline",
  });
});
