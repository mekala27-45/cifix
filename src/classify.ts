import type { FailureClass, Finding, LogLine } from "./types.ts";

interface Rule { failureClass: FailureClass; title: string; pattern: RegExp; weight: number; }
const RULES: Rule[] = [
  { failureClass: "timeout", title: "Job or step timed out", weight: 95, pattern: /job (?:has )?timed out|exceeded the maximum execution time|operation timed out after|step timed out|deadline exceeded/i },
  { failureClass: "flaky", title: "Flaky test signal", weight: 92, pattern: /\bflaky\b|intermittent failure|passed on retry|succeeded on retry|retry \d+ (?:passed|succeeded)/i },
  { failureClass: "resource", title: "Runner ran out of resources", weight: 94, pattern: /out of memory|OOMKilled|no space left on device|disk quota exceeded|Killed\s*$/i },
  { failureClass: "permission", title: "Permission or credential failure", weight: 93, pattern: /permission denied|403 Forbidden|401 Unauthorized|authentication failed|access denied|Resource not accessible by integration/i },
  { failureClass: "network", title: "Network failure reaching a remote service", weight: 90, pattern: /ECONNRESET|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|connection reset|network is unreachable|502 Bad Gateway|503 Service Unavailable|504 Gateway Timeout|temporary failure in name resolution/i },
  { failureClass: "dependency", title: "Dependency resolution or install failure", weight: 91, pattern: /npm ERR! (?:404|code E404)|No matching distribution found|Could not find a version that satisfies|failed to select a version|version solving failed|package .* not found in (?:the )?registry|Could not resolve dependencies|ERESOLVE/i },
  { failureClass: "compile", title: "Compile or type error", weight: 90, pattern: /error TS\d+:|error\[E\d+\]:|SyntaxError:|compilation failed|build failed with \d+ error|undefined: [A-Za-z_]|cannot find symbol|error: expected .* before/i },
  { failureClass: "lint", title: "Lint or format check failure", weight: 88, pattern: /eslint.*(?:error|problems?)|prettier.*(?:code style|check failed)|ruff.*(?:error|found \d+)|clippy::|gofmt.*(?:diff|not formatted)|lint(?:ing)? (?:failed|errors?)/i },
  { failureClass: "test", title: "Test failure", weight: 89, pattern: /\bFAIL(?:ED|URE)?\b.*(?:test|spec)|AssertionError|assert(?:ion)? failed|\d+ (?:tests? )?(?:failed|failing)|test result: FAILED|--- FAIL:/i },
  { failureClass: "config", title: "Workflow or configuration error", weight: 87, pattern: /invalid workflow|yaml.*(?:parse|syntax) error|unknown (?:key|property).*workflow|configuration error|missing required (?:input|environment variable)/i },
  { failureClass: "dependency", title: "Missing module at runtime", weight: 80, pattern: /Cannot find module|ModuleNotFoundError|No module named|package .* is not in (?:GOROOT|std)/i },
  { failureClass: "unknown", title: "Unclassified error line", weight: 40, pattern: /^##\[error\]|^ERROR:|fatal:/i },
];

export function classify(lines: LogLine[]): Finding[] {
  const byClass = new Map<FailureClass, Finding & { hits: number }>();
  for (const line of lines) {
    for (const rule of RULES) {
      if (!rule.pattern.test(line.text)) continue;
      const existing = byClass.get(rule.failureClass);
      const evidence = line.text.trim().slice(0, 220);
      if (!existing) {
        byClass.set(rule.failureClass, {
          id: rule.failureClass, failureClass: rule.failureClass, title: rule.title,
          confidence: rule.weight / 100, firstLine: line.number, step: line.step,
          evidence: evidence ? [evidence] : [], score: rule.weight, cascade: false, hits: 1,
        });
      } else {
        existing.hits += 1;
        if (evidence && existing.evidence.length < 3 && !existing.evidence.includes(evidence)) existing.evidence.push(evidence);
      }
      break;
    }
  }
  const findings = [...byClass.values()];
  // Cascade suppression: a generic unknown or a late test failure after an
  // earlier compile or dependency break is usually a consequence, not a cause.
  const earliestCausal = findings
    .filter((f) => ["compile", "dependency", "config", "permission", "resource"].includes(f.failureClass))
    .sort((a, b) => a.firstLine - b.firstLine)[0];
  for (const f of findings) {
    f.score = Math.round(f.confidence * 100 + Math.min(6, f.hits - 1) * 2);
    if (earliestCausal && f !== earliestCausal && f.firstLine > earliestCausal.firstLine
      && ["test", "unknown", "lint"].includes(f.failureClass)) {
      f.cascade = true;
      f.score -= 25;
    }
    if (f.failureClass === "unknown" && findings.length > 1) { f.cascade = true; f.score -= 20; }
  }
  return findings
    .map(({ hits: _hits, ...rest }) => rest)
    .sort((a, b) => b.score - a.score || a.firstLine - b.firstLine);
}
