import type { FailureClass, FixStep } from "./types.ts";

const PLANS: Record<FailureClass, Array<[string, string, string]>> = {
  compile: [
    ["Reproduce locally", "Run the same build command from the failing step on a clean checkout.", "The same compiler error appears locally."],
    ["Fix the first error only", "Later errors often cascade from the first. Fix the earliest file and line in the evidence, then rebuild.", "Build passes or the error list shrinks to a new first error."],
    ["Add a guard", "Keep type checking in the pull request checks so the break is caught before merge.", "A deliberate type error fails the check."],
  ],
  test: [
    ["Reproduce the failing test", "Run only the named test locally with the same seed and environment.", "The test fails locally, or passes and points at environment drift."],
    ["Decide code or expectation", "Read the assertion against the intended behavior before changing either side.", "The change states which side was wrong and why."],
    ["Run the full suite", "A narrow fix can break neighbors. Run the whole suite before pushing.", "Full suite passes locally."],
  ],
  lint: [
    ["Run the formatter", "Apply the project formatter, then review the diff before committing.", "Format check passes with no unrelated churn."],
    ["Fix remaining lint errors", "Address rule violations in code. Disable a rule only with a written reason.", "Lint command exits zero."],
  ],
  dependency: [
    ["Check the package and version", "Confirm the package name, requested version, and registry availability from the evidence line.", "The requested version exists or the pin is corrected."],
    ["Refresh the lockfile deliberately", "Update the lockfile in its own commit and review what changed.", "Clean install from the lockfile succeeds."],
    ["Pin the toolchain", "Record the runtime version the lockfile was built with.", "Fresh runner install matches local install."],
  ],
  network: [
    ["Check service status", "Confirm whether the remote service or registry had an incident at the failure time.", "Incident confirmed or ruled out."],
    ["Add bounded retries", "Retry idempotent downloads with backoff. Never retry a publish or deploy step blindly.", "A simulated drop recovers within the retry budget."],
    ["Cache dependencies", "Cache the dependency store keyed by the lockfile hash to cut network exposure.", "Second run restores from cache."],
  ],
  timeout: [
    ["Find where time went", "Use the step timeline to locate the long step before raising any limit.", "The slow step is named with its duration."],
    ["Split or speed up", "Shard tests, cache builds, or remove redundant work. Raise the limit only with evidence.", "Job finishes with headroom under the limit."],
    ["Add a step timeout", "Bound each long step so one hang fails fast with a clear location.", "A forced hang fails at the step bound."],
  ],
  flaky: [
    ["Quarantine with a ticket", "Mark the test flaky, keep it visible, and link an owner and a fix date.", "The suite is green and the flaky test is tracked."],
    ["Remove shared state", "Look for timing, ordering, network, and shared fixture causes in that order.", "Repeated runs pass in random order."],
    ["Track flake rate", "Record pass and fail per run so the fix can be proven.", "Flake rate trends to zero."],
  ],
  permission: [
    ["Check token scope", "Confirm the job token or credential carries the exact permission the step needs, and no more.", "The step succeeds with least privilege."],
    ["Rotate exposed credentials", "If a secret appeared in the log, rotate it before anything else.", "Old credential is revoked."],
  ],
  resource: [
    ["Measure peak usage", "Record memory and disk use for the failing step.", "Peak numbers are known, not guessed."],
    ["Reduce or resize", "Stream large files, prune caches, or move to a larger runner with the measurement attached.", "Job completes with headroom."],
  ],
  config: [
    ["Validate the workflow file", "Run a workflow linter and schema check locally before pushing.", "Validation passes locally."],
    ["Check required inputs", "Confirm every required input and environment variable is set for this trigger.", "A manual run reaches the first real step."],
  ],
  unknown: [
    ["Read around the first error", "Open the log at the first error line and read fifty lines before it.", "The failing command is identified."],
    ["Reproduce locally", "Run that command on a clean checkout.", "Failure reproduces or the difference is named."],
  ],
};

export function fixPlan(cls: FailureClass): FixStep[] {
  return PLANS[cls].map(([action, detail, verify], i) => ({ order: i + 1, action, detail, verify }));
}

export function rerunAdvice(cls: FailureClass): { advice: string; safe: boolean } {
  switch (cls) {
    case "network":
      return { safe: true, advice: "Rerun is reasonable once. A second identical network failure means fix retries and caching instead of rerunning again." };
    case "flaky":
      return { safe: true, advice: "Rerun to unblock, then quarantine the flaky test with an owner. Reruns without a ticket hide the problem." };
    case "timeout":
      return { safe: false, advice: "Do not rerun unchanged. A timeout usually repeats and burns runner minutes. Split or speed up the slow step first." };
    case "permission":
      return { safe: false, advice: "Do not rerun. Permissions do not heal between runs. Fix the token scope first." };
    case "resource":
      return { safe: false, advice: "Do not rerun unchanged. The same step will exhaust the same limit." };
    case "unknown":
      return { safe: false, advice: "Hold the rerun until the first error is identified. A blind rerun destroys the evidence trail." };
    default:
      return { safe: false, advice: "Do not rerun unchanged. This failure is deterministic in the code or configuration. Fix first, then push." };
  }
}
