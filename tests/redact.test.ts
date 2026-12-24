import assert from "node:assert/strict";
import test from "node:test";
import { analyze } from "../src/analyze.ts";
import { redactSecrets } from "../src/redact.ts";
import { toHtml, toJson, toMarkdown } from "../src/report.ts";

test("redacts common secret shapes", () => {
  const input = [
    "ghp_abcdefghijklmnopqrstuvwxyz0123456789",
    "AKIAIOSFODNN7EXAMPLE",
    "Authorization: Bearer abcdefghijklmnop",
    "https://user:s3cretpass@example.com/repo.git",
    "api_key = supersecretvalue",
    "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signaturepart123",
  ].join("\n");
  const r = redactSecrets(input);
  for (const leak of ["ghp_", "AKIA", "abcdefghijklmnop", "s3cretpass", "supersecretvalue", "eyJ"]) {
    assert.ok(!r.text.includes(leak), leak);
  }
  assert.ok(r.count >= 6);
});
test("secrets never reach any report format", () => {
  const a = analyze("password=hunter2secret\nFAIL src/x.test.ts AssertionError boom happened");
  for (const out of [toMarkdown(a), toHtml(a), toJson(a)]) assert.ok(!out.includes("hunter2secret"));
});
test("html report escapes log content", () => {
  const a = analyze("<script>alert(1)</script> FAIL src/x.test.ts AssertionError boom");
  assert.ok(!toHtml(a).includes("<script>alert"));
});
