import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { analyze } from "./analyze.ts";
import { runEval } from "./eval.ts";
import { toHtml, toJson, toMarkdown } from "./report.ts";
import { SAMPLE_LOG } from "./sample.ts";
import { Refusal } from "./types.ts";

const [command, ...rest] = process.argv.slice(2);
function flag(name: string): string | null {
  const i = rest.indexOf(name);
  return i >= 0 ? rest[i + 1] ?? null : null;
}
try {
  if (command === "demo") {
    console.log(toMarkdown(analyze(SAMPLE_LOG)));
  } else if (command === "eval") {
    const r = runEval();
    console.log(`eval ${r.passed}/${r.total} gates passed`);
    for (const f of r.failures) console.log(`FAIL ${f}`);
    if (r.failures.length) process.exit(1);
  } else if (command === "analyze") {
    const file = rest.find((a) => !a.startsWith("--") && a !== flag("--format") && a !== flag("--out"));
    if (!file) throw new Refusal(["usage: analyze <log-file> [--format md|html|json] [--out dir]"]);
    const a = analyze(readFileSync(file, "utf8"));
    const format = flag("--format") ?? "md";
    const out = flag("--out");
    if (out) {
      mkdirSync(out, { recursive: true });
      writeFileSync(join(out, "report.md"), toMarkdown(a));
      writeFileSync(join(out, "report.html"), toHtml(a));
      writeFileSync(join(out, "report.json"), toJson(a));
      console.log(`wrote report.md report.html report.json to ${out}`);
    } else {
      console.log(format === "json" ? toJson(a) : format === "html" ? toHtml(a) : toMarkdown(a));
    }
  } else {
    console.log("usage: cifix demo | eval | analyze <log-file> [--format md|html|json] [--out dir]");
    process.exit(command ? 2 : 0);
  }
} catch (e) {
  if (e instanceof Refusal) { console.error(`refused: ${e.problems.join("; ")}`); process.exit(2); }
  throw e;
}
