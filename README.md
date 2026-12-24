# cifix

CI failure explainer in TypeScript. Paste a failed job log and get the
ranked root cause with quoted evidence, an ordered fix plan, and a clear
answer on whether a rerun is worth it.

Live demo: https://mekala27-45.github.io/cifix/

## Why

A red job buries the real error under thousands of lines and a tail of
consequences. The first error is usually the cause, later failures are
often cascade, and a blind rerun wastes runner minutes on deterministic
breaks. cifix reads the log the way an experienced engineer does: find
the step, find the first real signal, separate cause from cascade, then
decide fix or rerun.

## What it does

- Provider aware parsing for GitHub Actions, GitLab CI, and generic logs.
  Steps, timestamps, exit codes, duration, and a timeline are extracted.
  ANSI color codes are stripped before matching.
- Failure classification into compile, test, lint, dependency, network,
  timeout, flaky, permission, resource, config, and unknown, each with
  confidence, first line, step, and up to three evidence lines.
- Root cause ranking with cascade suppression. A test failure after a
  compile break ranks below the compile error and is marked cascade.
- Secret redaction before analysis. Tokens, keys, bearer credentials,
  password assignments, and credential bearing URLs never reach a report.
- Ordered fix plan per failure class, each step with a verification.
- Rerun advice that separates transient failures, where one rerun is
  reasonable, from deterministic breaks, where a rerun only burns time.
- Reports in Markdown, HTML with escaped log content, and JSON.
- Refusal with named problems for empty, binary, or too short input.
  A clean log reports no failure signal instead of inventing a cause.

## Run

Requires Node 22 or newer. No dependencies.

```bash
node src/cli.ts demo
node src/cli.ts eval
node src/cli.ts analyze examples/github-actions-test-failure.log
node src/cli.ts analyze examples/gitlab-network-failure.log --format json
node src/cli.ts analyze examples/github-actions-test-failure.log --out reports
node --test
```

Exit codes: 0 success, 1 evaluation failure, 2 refused input or usage.

## Architecture

Eight small modules under `src`. `redact` runs first so secrets cannot
leak into evidence. `parse` detects the provider and builds lines,
steps, and timeline. `classify` applies ordered rules and ranks findings
with cascade suppression. `plan` holds fix plans and rerun advice per
class. `analyze` orchestrates and refuses bad input. `report` renders
Markdown, HTML, and JSON. `eval` holds labeled logs with exact expected
provider, root cause, and rerun verdict. Design notes live in
`docs/architecture.md`.

## Verification

15 unit tests across parsing, classification, redaction, and planning.
Evaluation gates cover 16 labeled logs across all failure classes and
both providers, plus secret redaction, refusal, and clean log gates:
19 of 19 passing. Demo log ranks the checkout test failure first,
redacts the planted bearer token, and advises against a blind rerun.

## Limits

- Rule based classification. A failure phrasing outside the rule set
  lands in unknown with the first error line quoted, never a guess.
- One job log at a time. Matrix jobs are explained per log so evidence
  stays exact.
- Redaction covers common secret shapes. Treat any log with a real
  secret as exposed and rotate the credential.

## Roadmap

- More provider dialects, starting with Jenkins and CircleCI markers.
- Flake history across runs to prove a quarantine worked.
- Step duration comparison against a baseline run.
