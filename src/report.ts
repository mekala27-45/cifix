import type { Analysis } from "./types.ts";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function toMarkdown(a: Analysis): string {
  const lines = [
    "# CI failure explanation", "",
    `- Provider: ${a.provider}`,
    `- Lines: ${a.lineCount}, steps: ${a.stepCount}`,
    `- Exit codes: ${a.exitCodes.join(", ") || "none recorded"}`,
    `- Duration: ${a.durationSeconds === null ? "unknown" : `${a.durationSeconds}s`}`,
    `- Secrets redacted: ${a.redactionCount}${a.redactionKinds.length ? ` (${a.redactionKinds.join(", ")})` : ""}`,
    "", "## Summary", "", a.summary, "", "## Ranked causes", "",
  ];
  for (const f of a.findings) {
    lines.push(`### ${f.title} (${f.failureClass}, score ${f.score}${f.cascade ? ", cascade" : ""})`, "");
    lines.push(`Step ${f.step}, first seen at line ${f.firstLine}, confidence ${f.confidence.toFixed(2)}.`, "");
    for (const e of f.evidence) lines.push(`- Evidence: ${e}`);
    lines.push("");
  }
  lines.push("## Fix plan", "");
  for (const s of a.fixPlan) lines.push(`${s.order}. **${s.action}.** ${s.detail} Verify: ${s.verify}`);
  lines.push("", "## Rerun advice", "", a.rerunAdvice, "");
  return lines.join("\n");
}

export function toHtml(a: Analysis): string {
  const cards = a.findings.map((f) => `<section><h3>${esc(f.title)}</h3><p>${esc(f.failureClass)} score ${f.score}${f.cascade ? " cascade" : ""}, step ${esc(f.step)}, line ${f.firstLine}</p><ul>${f.evidence.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></section>`).join("");
  const steps = a.fixPlan.map((s) => `<li><strong>${esc(s.action)}.</strong> ${esc(s.detail)} Verify: ${esc(s.verify)}</li>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>cifix report</title></head><body><h1>CI failure explanation</h1><p>${esc(a.summary)}</p><p>Provider ${esc(a.provider)}, ${a.lineCount} lines, ${a.redactionCount} secrets redacted.</p>${cards}<h2>Fix plan</h2><ol>${steps}</ol><h2>Rerun advice</h2><p>${esc(a.rerunAdvice)}</p></body></html>`;
}

export function toJson(a: Analysis): string { return JSON.stringify(a, null, 2); }
