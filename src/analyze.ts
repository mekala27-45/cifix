import { classify } from "./classify.ts";
import { detectProvider, parseLog } from "./parse.ts";
import { fixPlan, rerunAdvice } from "./plan.ts";
import { redactSecrets } from "./redact.ts";
import { Refusal, type Analysis } from "./types.ts";

export function analyze(input: string): Analysis {
  const problems: string[] = [];
  if (typeof input !== "string" || input.trim().length === 0) problems.push("log is empty");
  if (input.includes("\u0000")) problems.push("log contains binary data");
  if (input.trim().length > 0 && input.trim().length < 20) problems.push("log is too short to explain");
  if (problems.length) throw new Refusal(problems);

  const redacted = redactSecrets(input);
  const provider = detectProvider(redacted.text);
  const parsed = parseLog(redacted.text, provider);
  const findings = classify(parsed.lines);
  const rootCause = findings.find((f) => !f.cascade) ?? findings[0] ?? null;
  const cls = rootCause?.failureClass ?? "unknown";
  const rerun = rerunAdvice(cls);
  const summary = rootCause
    ? `${rootCause.title} in step ${rootCause.step} at line ${rootCause.firstLine}. ${findings.length} finding${findings.length === 1 ? "" : "s"} ranked, ${findings.filter((f) => f.cascade).length} marked as cascade.`
    : "No failure signal found. The log reads clean, so check that the full failing job log was supplied.";
  return {
    provider, lineCount: parsed.lines.length, stepCount: parsed.steps.length,
    exitCodes: parsed.exitCodes, durationSeconds: parsed.durationSeconds,
    redactionCount: redacted.count, redactionKinds: redacted.kinds,
    findings, rootCause, timeline: parsed.timeline,
    fixPlan: fixPlan(cls), rerunAdvice: rerun.advice, rerunSafe: rerun.safe, summary,
  };
}
