export type Provider = "github-actions" | "gitlab" | "generic";
export type FailureClass =
  | "compile" | "test" | "lint" | "dependency" | "network"
  | "timeout" | "flaky" | "permission" | "resource" | "config" | "unknown";

export interface LogLine { number: number; raw: string; text: string; timestamp: string | null; step: string; }
export interface TimelineEvent { line: number; kind: string; label: string; timestamp: string | null; }
export interface Finding {
  id: string; failureClass: FailureClass; title: string; confidence: number;
  firstLine: number; step: string; evidence: string[]; score: number; cascade: boolean;
}
export interface FixStep { order: number; action: string; detail: string; verify: string; }
export interface Analysis {
  provider: Provider; lineCount: number; stepCount: number; exitCodes: number[];
  durationSeconds: number | null; redactionCount: number; redactionKinds: string[];
  findings: Finding[]; rootCause: Finding | null; timeline: TimelineEvent[];
  fixPlan: FixStep[]; rerunAdvice: string; rerunSafe: boolean; summary: string;
}
export class Refusal extends Error {
  problems: string[];
  constructor(problems: string[]) { super(problems.join("; ")); this.problems = problems; }
}
