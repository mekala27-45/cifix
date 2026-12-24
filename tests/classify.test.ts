import assert from "node:assert/strict";
import test from "node:test";
import { analyze } from "../src/analyze.ts";
import { CASES } from "../src/eval.ts";

test("every labeled case ranks the expected root cause", () => {
  for (const c of CASES) {
    const a = analyze(c.log);
    assert.equal(a.rootCause?.failureClass, c.root, c.name);
    assert.equal(a.provider, c.provider, c.name);
    assert.equal(a.rerunSafe, c.rerunSafe, c.name);
  }
});
test("cascade findings rank below the causal finding", () => {
  const a = analyze("error TS1005: semicolon expected\nFAIL src/app.test.ts\nTests: 4 failed, 2 passed");
  assert.equal(a.findings[0].failureClass, "compile");
  const testFinding = a.findings.find((f) => f.failureClass === "test");
  assert.equal(testFinding?.cascade, true);
});
test("evidence lines are capped and quoted", () => {
  const a = analyze(Array.from({ length: 9 }, (_, i) => `FAIL src/t${i}.test.ts AssertionError x`).join("\n"));
  assert.ok((a.rootCause?.evidence.length ?? 0) <= 3);
  assert.ok(a.rootCause?.evidence[0].includes("AssertionError"));
});
test("clean log invents no root cause", () => {
  const a = analyze("build finished\nall 88 checks passed cleanly today");
  assert.equal(a.rootCause, null);
});
