# Architecture

## Pipeline

Redact, parse, classify, rank, plan, report. Each stage is a pure
function over plain data, which keeps the whole flow deterministic and
testable offline.

## Decisions

- Redaction runs before parsing. Evidence lines are quoted from the
  redacted text, so a secret cannot reach any report format. The
  redaction count and kinds are reported so the reader knows material
  was removed.
- Rules are ordered by specificity. A flaky marker wins over the test
  failure on the same line, and a timeout wins over generic error
  markers. First matching rule per line keeps evidence attribution exact.
- Cascade suppression encodes one engineering habit: fix the first
  causal break. Test, lint, and unknown findings after an earlier
  compile, dependency, config, permission, or resource finding lose
  score and carry a cascade mark instead of competing for root cause.
- Rerun advice is a verdict, not a suggestion list. Transient classes
  allow one rerun with a follow up duty. Deterministic classes say no
  and name the fix order.
- Unknown is an honest answer. When no rule matches, the first error
  line is quoted and the plan starts with reading around it.

## Tradeoffs

- Rules need maintenance as runners and frameworks change phrasing. The
  labeled evaluation set makes a phrasing change visible as a gate
  failure instead of a silent misrank.
- Confidence comes from rule specificity, not statistics. It ranks
  findings inside one log and is not comparable across logs.
