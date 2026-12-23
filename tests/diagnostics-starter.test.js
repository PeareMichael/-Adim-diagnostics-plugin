"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "plugin/main.js"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

function createPlugin(request) {
  const context = { console, Promise, Object, Array, String, RegExp, Math, JSON };
  if (request) context.extenza = { request };
  vm.createContext(context);
  vm.runInContext(source, context, { timeout: 1000 });
  return { api: context.extenzaPlugin, context };
}

test("manifest identity, compatibility and entry point are valid", () => {
  assert.equal(manifest.manifestVersion, 1);
  assert.equal(manifest.id, "com.extenza.admin-diagnostics");
  assert.equal(manifest.version, "0.1.0");
  assert.equal(manifest.entry, "plugin/main.js");
  assert.equal(manifest.runtime.apiVersion, "1");
  assert.equal(manifest.apiCompatibility.minimum, "1.0.0");
  assert.equal(manifest.apiCompatibility.maximumExclusive, "2.0.0");
});

test("manifest requests only the bounded native information panel", () => {
  assert.deepEqual(manifest.requestedCapabilities.map(x => x.id), ["ui.panel.show"]);
  assert.equal(manifest.dependencies.length, 0);
});

test("manifest payload sizes and SHA-256 digests match exact file bytes", () => {
  assert.ok(manifest.files.length > 0);
  for (const item of manifest.files) {
    const bytes = fs.readFileSync(path.join(root, item.path));
    assert.equal(bytes.length, item.size, item.path + " size");
    assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"), item.sha256, item.path + " digest");
  }
});

test("plugin exposes immutable host lifecycle callbacks", () => {
  const { api } = createPlugin(async () => ({ shown: true }));
  assert.equal(typeof api.onStart, "function");
  assert.equal(typeof api.onStop, "function");
  assert.equal(Object.isFrozen(api), true);
});

test("startup runs four normalized baseline checks and requests only the native panel", async () => {
  const calls = [];
  const { api } = createPlugin(async (...args) => {
    calls.push(args);
    return { shown: true };
  });
  const report = await api.onStart();
  assert.equal(report.results.length, 4);
  assert.deepEqual(Array.from(report.results, x => x.status), ["pass", "pass", "pass", "pass"]);
  assert.deepEqual(JSON.parse(JSON.stringify(report.counts)), { pass: 4, warn: 0, fail: 0, skip: 0 });
  assert.equal(report.display.status, "shown");
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "ui.panel.show");
  assert.equal(calls[0][1], 1);
  assert.equal(calls[0][2].title, "Admin Diagnostics v0.1");
  assert.equal(calls[0][2].message.includes("browsing history"), true);
  assert.equal(calls[0][2].message.length <= 1200, true);
});

test("denied panel permission does not crash startup or falsify diagnostic results", async () => {
  const { api } = createPlugin(async () => { throw new Error("permission denied"); });
  const report = await api.onStart();
  assert.equal(report.counts.pass, 4);
  assert.equal(report.display.status, "unavailable");
});

test("missing host bridge is reported safely without attempting a privileged call", async () => {
  const { api } = createPlugin(null);
  const report = await api.onStart();
  assert.equal(report.results[0].status, "fail");
  assert.equal(report.display.status, "unavailable");
});

test("stop callback marks lifecycle inactive and creates no background work", async () => {
  const { api } = createPlugin(async () => ({ shown: true }));
  await api.onStart();
  api.onStop();
  const report = api.runChecks();
  assert.equal(report.results.find(x => x.id === "starter.lifecycle").status, "warn");
});

test("diagnostic source contains no browser history, cookie, credential or network API calls", () => {
  for (const forbidden of ["document.cookie", "localStorage", "fetch(", "XMLHttpRequest", "history.", "location.href"]) {
    assert.equal(source.includes(forbidden), false, "forbidden access: " + forbidden);
  }
});
