"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createDiagnosticsRunner } = require("../src/diagnostics-core");
const { createHostPanelReporter, formatReport } = require("../src/host-panel");
const resultSchema = JSON.parse(fs.readFileSync(path.join(__dirname, "../schemas/diagnostics-result.schema.json"), "utf8"));

test("runner normalizes all supported outcomes and calculates aggregate status", async () => {
  const runner = createDiagnosticsRunner({ checks: [
    { id: "runtime.start", title: "Runtime", category: "runtime", run: async () => ({ status: "pass", summary: "Ready" }) },
    { id: "permissions.optional", title: "Optional permission", category: "permissions", run: async () => ({ status: "skip", summary: "Not granted" }) },
    { id: "storage.health", title: "Storage", category: "storage", run: async () => ({ status: "warn", summary: "Near quota" }) },
    { id: "feature.config", title: "Feature", category: "feature", run: async () => ({ status: "fail", summary: "Invalid configuration" }) }
  ] });
  const report = await runner.run();
  assert.deepEqual(report.counts, { pass: 1, warn: 1, fail: 1, skip: 1 });
  assert.equal(report.overallStatus, "fail");
  assert.equal(report.results.length, 4);
});

test("one thrown check does not prevent later checks from running", async () => {
  let laterRan = false;
  const runner = createDiagnosticsRunner({ checks: [
    { id: "first.check", title: "First", category: "test", run: async () => { throw new Error("secret details"); } },
    { id: "second.check", title: "Second", category: "test", run: async () => { laterRan = true; return { status: "pass", summary: "OK" }; } }
  ] });
  const report = await runner.run();
  assert.equal(report.results[0].status, "fail");
  assert.equal(report.results[0].summary, "Check failed unexpectedly.");
  assert.equal(report.results[0].details.length, 0);
  assert.equal(laterRan, true);
});

test("timed-out check receives abort signal and is reported as failure", async () => {
  let aborted = false;
  const runner = createDiagnosticsRunner({ timeoutMs: 10, checks: [
    { id: "slow.check", title: "Slow", category: "runtime", run: ({ signal }) => new Promise(resolve => {
      signal.addEventListener("abort", () => { aborted = true; resolve({ status: "pass", summary: "late" }); });
    }) }
  ] });
  const report = await runner.run();
  assert.equal(report.results[0].status, "fail");
  assert.equal(report.results[0].summary, "Check timed out.");
  assert.equal(aborted, true);
});

test("invalid result shapes fail closed and output strings are bounded", async () => {
  const runner = createDiagnosticsRunner({ checks: [
    { id: "bad.result", title: "Bad", category: "test", run: async () => ({ status: "unknown", summary: "x".repeat(500) }) }
  ] });
  const report = await runner.run();
  assert.equal(report.results[0].status, "fail");
  assert.equal(report.results[0].summary, "Check returned an unsupported status.");
});

test("runner rejects duplicate and unknown check identifiers", async () => {
  assert.throws(() => createDiagnosticsRunner({ checks: [
    { id: "same.id", title: "A", category: "x", run() {} },
    { id: "same.id", title: "B", category: "x", run() {} }
  ] }), /Duplicate diagnostic check id/);
  const runner = createDiagnosticsRunner({ checks: [] });
  await assert.rejects(runner.run({ ids: ["missing.check"] }), /Unknown diagnostic check id/);
});

test("selected checks run only the requested group in stable order", async () => {
  const calls = [];
  const runner = createDiagnosticsRunner({ checks: [
    { id: "alpha.check", title: "Alpha", category: "x", run: async () => { calls.push("alpha"); return { status: "pass", summary: "ok" }; } },
    { id: "beta.check", title: "Beta", category: "x", run: async () => { calls.push("beta"); return { status: "pass", summary: "ok" }; } }
  ] });
  const report = await runner.run({ ids: ["beta.check"] });
  assert.deepEqual(calls, ["beta"]);
  assert.deepEqual(report.results.map(x => x.id), ["beta.check"]);
});

test("panel reporter does not call host without an explicit capability grant", async () => {
  let calls = 0;
  const reporter = createHostPanelReporter({ request: async () => { calls += 1; return { panelId: "p1", presentation: "accepted" }; } });
  const result = await reporter.present({
    overallStatus: "pass", counts: { pass: 1, warn: 0, fail: 0, skip: 0 }, results: []
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.reason, "capability_not_granted");
  assert.equal(calls, 0);
});

test("panel reporter uses only display-only v1 panel request with empty actions", async () => {
  let captured;
  const reporter = createHostPanelReporter({
    grantedCapabilities: ["ui.panel.present"],
    request: async (method, params) => { captured = { method, params }; return { panelId: "diag-1", presentation: "accepted" }; }
  });
  const result = await reporter.present({
    overallStatus: "warn",
    counts: { pass: 2, warn: 1, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "warn", summary: "Limited" }]
  });
  assert.equal(result.status, "shown");
  assert.equal(captured.method, "ui.panel.present");
  assert.deepEqual(captured.params.actions, []);
  assert.equal(captured.params.severity, "warning");
});

test("panel reporter treats permission denial as unavailable and never leaks exception text", async () => {
  const reporter = createHostPanelReporter({
    grantedCapabilities: ["ui.panel.present"],
    request: async () => { const error = new Error("sensitive internal detail"); error.code = "PERMISSION_DENIED"; throw error; }
  });
  const result = await reporter.present({ overallStatus: "pass", counts: { pass: 1, warn: 0, fail: 0, skip: 0 }, results: [] });
  assert.deepEqual(result, { status: "unavailable", reason: "permission_denied" });
  assert.equal(formatReport({ overallStatus: "pass", counts: { pass: 1, warn: 0, fail: 0, skip: 0 }, results: [] }).includes("sensitive"), false);
});

test("diagnostics result schema is independently versioned from host health summary", () => {
  assert.equal(resultSchema.$schema, "https://json-schema.org/draft/2020-12/schema");
  assert.equal(resultSchema.properties.schema.const, "syntax.diagnostics-result/0.1.0-draft");
  assert.deepEqual(resultSchema.properties.overallStatus.enum, ["pass", "warn", "fail", "skip"]);
  assert.equal(resultSchema.additionalProperties, false);
});

test("formatted report keeps separate lines for readable host presentation", () => {
  const body = formatReport({
    overallStatus: "pass",
    counts: { pass: 1, warn: 0, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "pass", summary: "Ready" }]
  });
  assert.equal(body.includes("\\n"), true);
});
