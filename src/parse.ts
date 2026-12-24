import type { LogLine, Provider, TimelineEvent } from "./types.ts";

const ANSI = /\u001b\[[0-9;]*m/g;
const GH_TS = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)\s?/;
const GL_TS = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))\s+/;

export function detectProvider(text: string): Provider {
  if (/##\[(?:error|group|warning)\]|Run actions\/|github\.com\/.*\/actions/i.test(text)) return "github-actions";
  if (/section_start:|ERROR: Job failed|gitlab|Running with gitlab-runner/i.test(text)) return "gitlab";
  return "generic";
}

export function parseLog(text: string, provider: Provider): { lines: LogLine[]; timeline: TimelineEvent[]; steps: string[]; exitCodes: number[]; durationSeconds: number | null } {
  const rawLines = text.replace(/\r\n/g, "\n").split("\n");
  const lines: LogLine[] = [];
  const timeline: TimelineEvent[] = [];
  const steps: string[] = [];
  const exitCodes: number[] = [];
  let step = "job";
  let firstTs: number | null = null;
  let lastTs: number | null = null;

  rawLines.forEach((raw, i) => {
    const number = i + 1;
    let clean = raw.replace(ANSI, "");
    let timestamp: string | null = null;
    const m = clean.match(provider === "gitlab" ? GL_TS : GH_TS) ?? clean.match(GH_TS);
    if (m) {
      timestamp = m[1];
      clean = clean.slice(m[0].length);
      const t = Date.parse(timestamp);
      if (!Number.isNaN(t)) { firstTs ??= t; lastTs = t; }
    }
    const group = clean.match(/^##\[group\](.+)$/) ?? clean.match(/^section_start:\d+:([^\r[]+)/);
    const runStep = clean.match(/^Run\s+(.+)$/);
    if (group) { step = group[1].trim(); if (!steps.includes(step)) steps.push(step); timeline.push({ line: number, kind: "step", label: step, timestamp }); }
    else if (runStep && provider === "github-actions") { step = runStep[1].trim().slice(0, 80); if (!steps.includes(step)) steps.push(step); timeline.push({ line: number, kind: "step", label: step, timestamp }); }
    if (/##\[error\]|ERROR: Job failed|Process completed with exit code/i.test(clean)) {
      timeline.push({ line: number, kind: "error", label: clean.replace(/^##\[error\]/, "").trim().slice(0, 120), timestamp });
    }
    const exit = clean.match(/exit code[: ]+(\d+)|exited with code[: ]+(\d+)|ERROR: Job failed: exit code (\d+)/i);
    if (exit) {
      const code = Number(exit[1] ?? exit[2] ?? exit[3]);
      if (!exitCodes.includes(code)) exitCodes.push(code);
      timeline.push({ line: number, kind: "exit", label: `exit code ${code}`, timestamp });
    }
    lines.push({ number, raw, text: clean, timestamp, step });
  });
  const durationSeconds = firstTs !== null && lastTs !== null && lastTs > firstTs ? Math.round((lastTs - firstTs) / 1000) : null;
  return { lines, timeline, steps: steps.length ? steps : ["job"], exitCodes, durationSeconds };
}
