import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { CreateProjectSchema } from "../lib/validation/blueprintSchema";

describe("Validation Layer Tests", () => {
  test("accepts valid project payload", () => {
    const valid = {
      title: "Smart Irrigation Fleet",
      description: "An automated solar irrigation mesh network monitoring soil moisture in remote orchards.",
      domain: "Smart Agriculture",
      complexity: "Production / Balanced",
      timelineWeeks: 12,
      mode: "demo",
    };

    const parsed = CreateProjectSchema.safeParse(valid);
    assert.strictEqual(parsed.success, true);
  });

  test("rejects empty or very short project description", () => {
    const invalid = {
      title: "App",
      description: "Too short",
      domain: "Web & Cloud Applications",
    };

    const parsed = CreateProjectSchema.safeParse(invalid);
    assert.strictEqual(parsed.success, false);
    if (!parsed.success) {
      assert.ok(parsed.error.errors.some((e) => e.path.includes("description")));
    }
  });

  test("rejects invalid domain string", () => {
    const invalid = {
      title: "Valid Title Test",
      description: "A valid long description for an enterprise logistics platform system.",
      domain: "InvalidFakeDomainXYZ",
    };

    const parsed = CreateProjectSchema.safeParse(invalid);
    assert.strictEqual(parsed.success, false);
  });
});
