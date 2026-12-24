const RULES: Array<[string, RegExp, string]> = [
  ["private-key", /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g, "[redacted private key]"],
  ["github-token", /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g, "[redacted token]"],
  ["github-token", /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g, "[redacted token]"],
  ["aws-key", /\bAKIA[0-9A-Z]{16}\b/g, "[redacted key]"],
  ["bearer", /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, "Bearer [redacted]"],
  ["jwt", /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, "[redacted token]"],
  ["url-credentials", /([a-z][a-z0-9+.-]*:\/\/)[^/@\s:]+:[^/@\s]+@/gi, "$1[redacted]@"],
  ["assignment", /\b(password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret)\b(\s*[:=]\s*)("[^"]*"|'[^']*'|\S+)/gi, "$1$2[redacted]"],
  ["hex-secret", /\b(?:sk|rk)-[A-Za-z0-9]{16,}\b/g, "[redacted key]"],
];

export function redactSecrets(input: string): { text: string; count: number; kinds: string[] } {
  let text = input;
  let count = 0;
  const kinds = new Set<string>();
  for (const [kind, pattern, replacement] of RULES) {
    text = text.replace(pattern, (...args: unknown[]) => {
      count += 1;
      kinds.add(kind);
      const groups = args.slice(1, -2) as string[];
      return replacement.replace(/\$(\d)/g, (_m, n: string) => groups[Number(n) - 1] ?? "");
    });
  }
  return { text, count, kinds: [...kinds].sort() };
}
