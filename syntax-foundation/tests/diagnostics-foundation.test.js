"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createDiagnosticsRunner, createPlatformChecks, MAX_CHECKS } = require("../src/diagnostics-core");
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
    overallStatus: "skip", counts: { pass: 0, warn: 0, fail: 0, skip: 0 }, results: []
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.reason, "capability_not_granted");
  assert.equal(calls, 0);
});

test("panel reporter uses only display-only v1 panel request with empty actions", async () => {
  let captured;
  const reporter = createHostPanelReporter({
    grantedCapabilities: [{ id: "ui.panel.present", version: 1 }],
    request: async (method, params) => { captured = { method, params }; return { panelId: "diag-1", presentation: "accepted" }; }
  });
  const result = await reporter.present({
    overallStatus: "warn",
    counts: { pass: 0, warn: 1, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "warn", summary: "Limited" }]
  });
  assert.equal(result.status, "shown");
  assert.equal(captured.method, "ui.panel.present");
  assert.deepEqual(captured.params.actions, []);
  assert.equal(captured.params.severity, "warning");
});

test("panel reporter treats permission denial as unavailable and never leaks exception text", async () => {
  const reporter = createHostPanelReporter({
    grantedCapabilities: [{ id: "ui.panel.present", version: 1 }],
    request: async () => { const error = new Error("sensitive internal detail"); error.code = "PERMISSION_DENIED"; throw error; }
  });
  const result = await reporter.present({ overallStatus: "skip", counts: { pass: 0, warn: 0, fail: 0, skip: 0 }, results: [] });
  assert.deepEqual(result, { status: "unavailable", reason: "permission_denied" });
  assert.equal(formatReport({ overallStatus: "skip", counts: { pass: 0, warn: 0, fail: 0, skip: 0 }, results: [] }).includes("sensitive"), false);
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
  assert.equal(body.includes(String.fromCharCode(10)), true);
});


test("caller cancellation aborts the active check and marks remaining checks skipped", async () => {
  const controller = new AbortController();
  let secondRan = false;
  const runner = createDiagnosticsRunner({ timeoutMs: 1000, checks: [
    { id: "first.wait", title: "Wait", category: "test", run: ({ signal }) => new Promise(resolve => {
      signal.addEventListener("abort", () => resolve({ status: "pass", summary: "late" }));
    }) },
    { id: "second.never", title: "Never", category: "test", run: async () => { secondRan = true; return { status: "pass", summary: "unexpected" }; } }
  ] });
  const pending = runner.run({ signal: controller.signal });
  setTimeout(() => controller.abort(), 5);
  const report = await pending;
  assert.equal(report.results[0].status, "skip");
  assert.equal(report.results[1].status, "skip");
  assert.equal(secondRan, false);
  assert.equal(report.overallStatus, "skip");
});

test("runner enforces the maximum check count and identifier length", () => {
  const makeCheck = id => ({ id, title: "Check", category: "test", run: async () => ({ status: "pass", summary: "OK" }) });
  assert.throws(() => createDiagnosticsRunner({ checks: Array.from({ length: MAX_CHECKS + 1 }, (_, i) => makeCheck("check." + i)) }), /cannot exceed/);
  assert.throws(() => createDiagnosticsRunner({ checks: [makeCheck("a".repeat(97))] }), /valid id/);
});

test("platform probes are injected, privacy-minimal and normalize unavailable capabilities", async () => {
  const checks = createPlatformChecks({
    getHostInfo: async () => ({ available: true, contractId: "syntax.plugin-host", protocol: "syntax.plugin/1" }),
    getGrantedCapabilities: async () => [{ id: "storage.private", version: 1 }],
    getStorageEstimate: async () => ({ usageBytes: 95, quotaBytes: 100 })
  });
  const report = await createDiagnosticsRunner({ checks }).run();
  assert.deepEqual(report.results.map(result => result.status), ["pass", "skip", "pass", "skip", "warn"]);
  assert.equal(JSON.stringify(report).includes("usageBytes"), false);
  assert.equal(JSON.stringify(report).includes("quotaBytes"), false);
});

test("platform probes report an unverified or mismatched host as warning", async () => {
  const checks = createPlatformChecks({
    getHostInfo: async () => ({ available: true, contractId: "other.host", protocol: "other/1" })
  });
  const report = await createDiagnosticsRunner({ checks }).run();
  assert.equal(report.results[0].status, "warn");
  assert.equal(report.results[0].summary, "Host contract identifier or protocol does not match the pinned draft.");
});

test("panel output contains real line breaks and never submits panel actions", async () => {
  let captured;
  const reporter = createHostPanelReporter({
    grantedCapabilities: [{ id: "ui.panel.present", version: 1 }],
    request: async (method, params) => {
      captured = { method, params };
      return { panelId: "panel.123", presentation: "accepted" };
    }
  });
  const report = {
    overallStatus: "pass",
    counts: { pass: 1, warn: 0, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "pass", summary: "Ready" }]
  };
  const body = formatReport(report);
  assert.equal(body.includes(String.fromCharCode(10)), true);
  assert.equal(body.includes(String.fromCharCode(92) + "n"), false);
  const result = await reporter.present(report);
  assert.equal(result.status, "shown");
  assert.deepEqual(captured.params.actions, []);
  assert.equal(captured.params.severity, "success");
});

test("panel reporter rejects malformed host panel identifiers", async () => {
  const reporter = createHostPanelReporter({
    grantedCapabilities: [{ id: "ui.panel.present", version: 1 }],
    request: async () => ({ panelId: "not a valid panel id", presentation: "accepted" })
  });
  const result = await reporter.present({ overallStatus: "skip", counts: { pass: 0, warn: 0, fail: 0, skip: 0 }, results: [] });
  assert.deepEqual(result, { status: "unavailable", reason: "invalid_host_response" });
});


test("panel formatter rejects inconsistent counts and aggregate status", () => {
  assert.throws(() => formatReport({
    overallStatus: "pass",
    counts: { pass: 2, warn: 0, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "pass", summary: "Ready" }]
  }), /counts do not match/);
  assert.throws(() => formatReport({
    overallStatus: "warn",
    counts: { pass: 1, warn: 0, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "pass", summary: "Ready" }]
  }), /overall status does not match/);
});

test("diagnostic result details are bounded, sanitized and immutable", async () => {
  const runner = createDiagnosticsRunner({ checks: [
    { id: "safe.output", title: "Safe", category: "test", run: async () => ({
      status: "pass",
      summary: "Ready\\u0000\\u0001",
      details: Array.from({ length: 20 }, () => "x".repeat(400))
    }) }
  ] });
  const report = await runner.run();
  assert.equal(report.results[0].summary.includes(String.fromCharCode(0)), false);
  assert.equal(report.results[0].details.length, 12);
  assert.equal(report.results[0].details[0].length, 240);
  assert.equal(Object.isFrozen(report.results[0]), true);
  assert.equal(Object.isFrozen(report.results[0].details), true);
});


test("health-summary probe accepts only the coarse host allowlist", async () => {
  const checks = createPlatformChecks({
    getGrantedCapabilities: async () => [{ id: "health.summary.read", version: 1 }],
    getHealthSummary: async () => ({
      schemaVersion: 1,
      checkedAt: "2026-12-25T12:00:00Z",
      overallStatus: "degraded",
      subsystems: [
        { id: "browser", status: "ok" },
        { id: "network", status: "degraded" }
      ]
    })
  });
  const report = await createDiagnosticsRunner({ checks }).run();
  const health = report.results.find(result => result.id === "host.health-summary");
  assert.equal(health.status, "warn");
  assert.deepEqual(health.details, ["network: degraded"]);
  assert.equal(JSON.stringify(report).includes("2026-12-25T12:00:00Z"), false);
});

test("health-summary probe rejects duplicate and unapproved subsystem identifiers", async () => {
  const checks = createPlatformChecks({
    getGrantedCapabilities: async () => [{ id: "health.summary.read", version: 1 }],
    getHealthSummary: async () => ({
      schemaVersion: 1,
      overallStatus: "ok",
      subsystems: [
        { id: "browser", status: "ok" },
        { id: "cookies", status: "ok" }
      ]
    })
  });
  const report = await createDiagnosticsRunner({ checks }).run();
  const health = report.results.find(result => result.id === "host.health-summary");
  assert.equal(health.status, "warn");
  assert.equal(health.summary, "Host health summary contains unsupported subsystem data.");
});


test("storage and host health probes are not called without their capability grants", async () => {
  let storageCalls = 0;
  let healthCalls = 0;
  const checks = createPlatformChecks({
    getGrantedCapabilities: async () => [],
    getStorageEstimate: async () => { storageCalls += 1; return { usageBytes: 1, quotaBytes: 10 }; },
    getHealthSummary: async () => { healthCalls += 1; return { schemaVersion: 1, overallStatus: "ok", subsystems: [{ id: "browser", status: "ok" }] }; }
  });
  const report = await createDiagnosticsRunner({ checks }).run();
  assert.equal(storageCalls, 0);
  assert.equal(healthCalls, 0);
  assert.equal(report.results.find(result => result.id === "storage.quota").status, "skip");
  assert.equal(report.results.find(result => result.id === "host.health-summary").status, "skip");
});


test("panel reporter does not treat an unsupported grant version as permission", async () => {
  let calls = 0;
  const reporter = createHostPanelReporter({
    grantedCapabilities: [{ id: "ui.panel.present", version: 2 }],
    request: async () => { calls += 1; return { panelId: "p1", presentation: "accepted" }; }
  });
  const result = await reporter.present({ overallStatus: "skip", counts: { pass: 0, warn: 0, fail: 0, skip: 0 }, results: [] });
  assert.equal(result.reason, "capability_not_granted");
  assert.equal(calls, 0);
});
