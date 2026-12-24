import { analyze } from "./analyze.ts";
import { Refusal, type FailureClass, type Provider } from "./types.ts";

interface Case { name: string; log: string; provider: Provider; root: FailureClass; rerunSafe: boolean; }
const gh = (body: string) => `2026-12-22T21:00:01.000Z ##[group]Run build\n${body}\n2026-12-22T21:02:01.000Z ##[error]Process completed with exit code 1.\n`;

export const CASES: Case[] = [
  { name: "typescript compile", provider: "github-actions", root: "compile", rerunSafe: false, log: gh("src/app.ts(12,5): error TS2345: Argument of type string is not assignable") },
  { name: "rust compile", provider: "github-actions", root: "compile", rerunSafe: false, log: gh("error[E0308]: mismatched types in src/main.rs") },
  { name: "test assertion", provider: "github-actions", root: "test", rerunSafe: false, log: gh("FAIL src/cart.test.ts\nAssertionError: expected 3 to equal 4\nTests: 1 failed, 9 passed") },
  { name: "lint", provider: "github-actions", root: "lint", rerunSafe: false, log: gh("eslint found problems in 3 files\nlint failed with 12 errors") },
  { name: "npm dependency", provider: "github-actions", root: "dependency", rerunSafe: false, log: gh("npm ERR! 404 Not Found - GET https://registry.npmjs.org/left-padx") },
  { name: "pip dependency", provider: "generic", root: "dependency", rerunSafe: false, log: "Collecting package\nERROR: No matching distribution found for requests==99.0\npip install failed hard today" },
  { name: "network reset", provider: "github-actions", root: "network", rerunSafe: true, log: gh("fetch failed: read ECONNRESET while downloading artifact") },
  { name: "dns network", provider: "generic", root: "network", rerunSafe: true, log: "curl: (6) temporary failure in name resolution for registry host\nstep aborted after retries exhausted" },
  { name: "timeout", provider: "github-actions", root: "timeout", rerunSafe: false, log: gh("The job has exceeded the maximum execution time of 60 minutes") },
  { name: "flaky", provider: "github-actions", root: "flaky", rerunSafe: true, log: gh("FAIL src/sync.test.ts flaky test detected, passed on retry 2") },
  { name: "permission", provider: "github-actions", root: "permission", rerunSafe: false, log: gh("remote: Permission denied to push to main branch\n403 Forbidden") },
  { name: "oom", provider: "gitlab", root: "resource", rerunSafe: false, log: "Running with gitlab-runner 17.0\nsection_start:1:build\nKilled\nERROR: Job failed: exit code 137" },
  { name: "disk", provider: "generic", root: "resource", rerunSafe: false, log: "writing layer tarball failed\nno space left on device while extracting image layers" },
  { name: "config", provider: "github-actions", root: "config", rerunSafe: false, log: gh("invalid workflow file: yaml parse error at line 14") },
  { name: "gitlab test", provider: "gitlab", root: "test", rerunSafe: false, log: "Running with gitlab-runner 17.0\n--- FAIL: TestCheckout\nERROR: Job failed: exit code 1" },
  { name: "cascade compile over test", provider: "github-actions", root: "compile", rerunSafe: false, log: gh("error TS1005: semicolon expected\nFAIL src/app.test.ts\nTests: 4 failed") },
];

export function runEval(): { passed: number; total: number; failures: string[] } {
  const failures: string[] = [];
  for (const c of CASES) {
    const a = analyze(c.log);
    if (a.provider !== c.provider) failures.push(`${c.name}: provider ${a.provider} != ${c.provider}`);
    if (a.rootCause?.failureClass !== c.root) failures.push(`${c.name}: root ${a.rootCause?.failureClass} != ${c.root}`);
    if (a.rerunSafe !== c.rerunSafe) failures.push(`${c.name}: rerunSafe ${a.rerunSafe} != ${c.rerunSafe}`);
    if (!a.rootCause?.evidence.length) failures.push(`${c.name}: missing evidence`);
  }
  // Secret redaction gate: planted secrets must never survive into output.
  const secretLog = gh("token ghp_abcdefghijklmnopqrstuvwxyz0123456789 leaked\npassword=hunter2secret\nFAIL src/x.test.ts AssertionError boom");
  const a = analyze(secretLog);
  const blob = JSON.stringify(a);
  if (blob.includes("ghp_") || blob.includes("hunter2secret")) failures.push("redaction: secret survived");
  if (a.redactionCount < 2) failures.push("redaction: count below 2");
  // Refusal gates.
  for (const bad of ["", "   \n  ", "short"]) {
    try { analyze(bad); failures.push(`refusal: accepted ${JSON.stringify(bad)}`); }
    catch (e) { if (!(e instanceof Refusal)) failures.push("refusal: wrong error type"); }
  }
  // Clean log gate: no root cause invented.
  const clean = analyze(gh("all steps finished cleanly\nTests: 88 passed, 88 total"));
  if (clean.rootCause !== null && clean.rootCause.failureClass !== "unknown") failures.push("clean: invented root cause");
  const total = CASES.length + 3;
  return { passed: total - new Set(failures.map((f) => f.split(":")[0])).size, total, failures };
}
