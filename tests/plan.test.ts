import assert from "node:assert/strict";
import test from "node:test";
import { analyze } from "../src/analyze.ts";
import { runEval } from "../src/eval.ts";
import { Refusal } from "../src/types.ts";

test("fix plan is ordered with verification", () => {
  const a = analyze("FAIL src/x.test.ts\nAssertionError: expected 1 to equal 2 today");
  assert.ok(a.fixPlan.length >= 2);
  assert.deepEqual(a.fixPlan.map((s) => s.order), a.fixPlan.map((_, i) => i + 1));
  assert.ok(a.fixPlan.every((s) => s.verify.length > 0));
});
test("rerun advice separates transient from deterministic", () => {
  assert.equal(analyze("read ECONNRESET while downloading the artifact now").rerunSafe, true);
  assert.equal(analyze("error TS2345: type mismatch in the build step").rerunSafe, false);
  assert.match(analyze("The job has exceeded the maximum execution time").rerunAdvice, /Do not rerun/);
});
test("empty and tiny logs are refused with problems", () => {
  for (const bad of ["", "  \n ", "short"]) {
    assert.throws(() => analyze(bad), (e: unknown) => e instanceof Refusal && e.problems.length > 0);
  }
});
test("evaluation gates all pass", () => {
  const r = runEval();
  assert.deepEqual(r.failures, []);
  assert.equal(r.passed, r.total);
});
