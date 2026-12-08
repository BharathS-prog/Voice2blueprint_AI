import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { synthesizeBlueprint } from "../lib/ai/synthesizer";
import { generateMarkdownDocumentation, generateProjectZip } from "../lib/export/exporter";

describe("Export Utility Tests", () => {
  const sampleBp = synthesizeBlueprint(
    "exp-1",
    "CloudFlow Gateway",
    "Event driven fintech multi-currency ledger settlements and webhook dispatching",
    "FinTech & Blockchain",
    "Production / Balanced"
  );

  test("generates comprehensive Markdown documentation with diagrams and tables", () => {
    const md = generateMarkdownDocumentation(sampleBp);

    assert.ok(md.includes("# CloudFlow Gateway"));
    assert.ok(md.includes("## 1. Executive Summary"));
    assert.ok(md.includes("## 2. Requirements Specification"));
    assert.ok(md.includes("## 4. System Architecture"));
    assert.ok(md.includes("```mermaid"));
    assert.ok(md.includes("```sql"));
    assert.ok(md.includes("## 11. Development Implementation Roadmap"));
  });

  test("generates ZIP project archive containing documentation and starter code", async () => {
    const zipBlob = await generateProjectZip(sampleBp);
    assert.ok(zipBlob);
    assert.ok(zipBlob.size > 500);
  });
});
