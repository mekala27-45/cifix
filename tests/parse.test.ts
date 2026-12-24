import assert from "node:assert/strict";
import test from "node:test";
import { analyze } from "../src/analyze.ts";
import { detectProvider, parseLog } from "../src/parse.ts";
import { SAMPLE_LOG } from "../src/sample.ts";

test("detects providers", () => {
  assert.equal(detectProvider("##[group]Run build"), "github-actions");
  assert.equal(detectProvider("Running with gitlab-runner"), "gitlab");
  assert.equal(detectProvider("plain output here"), "generic");
});
test("parses steps timestamps exit codes duration", () => {
  const a = analyze(SAMPLE_LOG);
  assert.equal(a.provider, "github-actions");
  assert.equal(a.stepCount, 3);
  assert.deepEqual(a.exitCodes, [1]);
  assert.equal(a.durationSeconds, 84);
  assert.ok(a.timeline.some((t) => t.kind === "step"));
});
test("strips ansi codes", () => {
  const p = parseLog("\u001b[31merror TS1005: bad\u001b[0m\nmore lines here ok", "generic");
  assert.equal(p.lines[0].text, "error TS1005: bad");
});
test("gitlab sections become steps", () => {
  const a = analyze("Running with gitlab-runner 17\nsection_start:1:test\n--- FAIL: TestX\nERROR: Job failed: exit code 1");
  assert.equal(a.provider, "gitlab");
  assert.equal(a.rootCause?.failureClass, "test");
});
