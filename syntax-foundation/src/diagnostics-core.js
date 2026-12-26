"use strict";

const STATUSES = Object.freeze(["pass", "warn", "fail", "skip"]);
const ID_PATTERN = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
const MAX_CHECKS = 128;
const MAX_SUMMARY_LENGTH = 240;
const MAX_DETAILS = 12;
const MAX_DETAIL_LENGTH = 240;

function boundedText(value, maxLength, fallback) {
  if (typeof value !== "string") return fallback;
  let clean = "";
  for (const character of value.slice(0, maxLength * 4)) {
    const code = character.charCodeAt(0);
    clean += code < 32 || code === 127 ? " " : character;
    if (clean.length >= maxLength) break;
  }
  clean = clean.trim();
  return clean || fallback;
}

function skippedResult(check, summary) {
  return Object.freeze({
    id: check.id,
    status: "skip",
    summary,
    details: Object.freeze([])
  });
}

function normalizeResult(check, value) {
  const invalid = summary => Object.freeze({
    id: check.id, status: "fail", summary, details: Object.freeze([])
  });
  try {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return invalid("Check returned an invalid result.");
    }
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      return invalid("Check returned an invalid result.");
    }
    const keys = Reflect.ownKeys(value);
    if (keys.some(key => typeof key !== "string")) {
      return invalid("Check returned an invalid result.");
    }
    const fields = Object.create(null);
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
        return invalid("Check returned an invalid result.");
      }
      fields[key] = descriptor.value;
    }
    if (!STATUSES.includes(fields.status)) {
      return invalid("Check returned an unsupported status.");
    }
    let details = [];
    if (fields.details !== undefined) {
      if (!Array.isArray(fields.details) || fields.details.length > 256) {
        return invalid("Check returned invalid details.");
      }
      if (Object.getPrototypeOf(fields.details) !== Array.prototype) {
        return invalid("Check returned invalid details.");
      }
      const detailKeys = Reflect.ownKeys(fields.details);
      if (detailKeys.length !== fields.details.length + 1
        || detailKeys.some(key => typeof key === "symbol"
          || (key !== "length" && !/^(0|[1-9][0-9]*)$/.test(key)))) {
        return invalid("Check returned invalid details.");
      }
      for (let i = 0; i < Math.min(fields.details.length, MAX_DETAILS); i++) {
        const descriptor = Object.getOwnPropertyDescriptor(fields.details, String(i));
        if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")
          || typeof descriptor.value !== "string") {
          return invalid("Check returned invalid details.");
        }
        const detail = boundedText(descriptor.value, MAX_DETAIL_LENGTH, "");
        if (detail) details.push(detail);
      }
    }
    return Object.freeze({
      id: check.id,
      status: fields.status,
      summary: boundedText(fields.summary, MAX_SUMMARY_LENGTH, "Check completed without a summary."),
      details: Object.freeze(details)
    });
  } catch (_) {
    return invalid("Check returned an invalid result.");
  }
}

function isAbortSignal(signal) {
  return Boolean(signal
    && typeof signal.aborted === "boolean"
    && typeof signal.addEventListener === "function"
    && typeof signal.removeEventListener === "function");
}

function createDiagnosticsRunner(options = {}) {
  const checks = options.checks;
  const timeoutMs = options.timeoutMs === undefined ? 3000 : options.timeoutMs;

  if (!Array.isArray(checks)) throw new TypeError("checks must be an array");
  if (checks.length > MAX_CHECKS) throw new RangeError("checks cannot exceed " + MAX_CHECKS);
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30000) {
    throw new RangeError("timeoutMs must be an integer between 1 and 30000");
  }

  const byId = new Map();
  for (const check of checks) {
    if (!check || typeof check !== "object"
      || typeof check.id !== "string" || check.id.length > 96 || !ID_PATTERN.test(check.id)
      || typeof check.title !== "string" || !check.title.trim()
      || typeof check.category !== "string" || !check.category.trim()
      || typeof check.run !== "function") {
      throw new TypeError("Each check requires a valid id, title, category and run function");
    }
    if (byId.has(check.id)) throw new Error("Duplicate diagnostic check id: " + check.id);
    byId.set(check.id, Object.freeze({
      id: check.id,
      title: boundedText(check.title, 80, "Diagnostic check"),
      category: boundedText(check.category, 48, "general"),
      run: check.run
    }));
  }

  async function runOne(check, externalSignal) {
    if (externalSignal && externalSignal.aborted) return skippedResult(check, "Run cancelled before this check started.");
    const controller = new AbortController();
    let timeout;
    let onExternalAbort;
    try {
      const work = Promise.resolve().then(() => check.run(Object.freeze({ signal: controller.signal })));
      const guards = [
        work,
        new Promise((_, reject) => {
          timeout = setTimeout(() => {
            const error = new Error("DIAGNOSTIC_TIMEOUT");
            error.name = "DiagnosticTimeoutError";
            reject(error);
            controller.abort();
          }, timeoutMs);
        })
      ];
      if (externalSignal) {
        guards.push(new Promise((_, reject) => {
          onExternalAbort = () => {
            const error = new Error("DIAGNOSTIC_ABORTED");
            error.name = "AbortError";
            reject(error);
            controller.abort();
          };
          externalSignal.addEventListener("abort", onExternalAbort, { once: true });
          if (externalSignal.aborted) onExternalAbort();
        }));
      }
      const outcome = await Promise.race(guards);
      return normalizeResult(check, outcome);
    } catch (error) {
      if (error && error.name === "AbortError") return skippedResult(check, "Run cancelled.");
      const timedOut = error && error.name === "DiagnosticTimeoutError";
      return Object.freeze({
        id: check.id,
        status: "fail",
        summary: timedOut ? "Check timed out." : "Check failed unexpectedly.",
        details: Object.freeze([])
      });
    } finally {
      if (timeout) clearTimeout(timeout);
      if (externalSignal && onExternalAbort) externalSignal.removeEventListener("abort", onExternalAbort);
      controller.abort();
    }
  }

  async function run(runOptions = {}) {
    if (!runOptions || typeof runOptions !== "object" || Array.isArray(runOptions)) {
      throw new TypeError("run options must be an object");
    }
    const requested = runOptions.ids === undefined ? Array.from(byId.keys()) : runOptions.ids;
    const signal = runOptions.signal;
    if (signal !== undefined && !isAbortSignal(signal)) throw new TypeError("signal must be an AbortSignal");
    if (!Array.isArray(requested) || requested.length > MAX_CHECKS || requested.some(id => typeof id !== "string")) {
      throw new TypeError("ids must be an array of at most " + MAX_CHECKS + " check identifiers");
    }
    const unique = new Set(requested);
    if (unique.size !== requested.length) throw new Error("Duplicate requested check id");
    for (const id of requested) {
      if (!byId.has(id)) throw new Error("Unknown diagnostic check id: " + id);
    }

    const results = [];
    for (const id of requested) results.push(await runOne(byId.get(id), signal));

    const counts = { pass: 0, warn: 0, fail: 0, skip: 0 };
    for (const result of results) counts[result.status] += 1;
    const overallStatus = counts.fail > 0 ? "fail"
      : counts.warn > 0 ? "warn"
      : counts.pass > 0 ? "pass"
      : "skip";
    return Object.freeze({
      schema: "syntax.diagnostics-result/0.1.0-draft",
      checkedAt: new Date().toISOString(),
      results: Object.freeze(results),
      counts: Object.freeze(counts),
      overallStatus
    });
  }

  return Object.freeze({ run, checkIds: Object.freeze(Array.from(byId.keys())) });
}

function snapshotProbeData(value, maxNodes = 512, maxBytes = 16384) {
  const seen = new WeakSet(); const encoder = new TextEncoder(); let nodes = 0;
  function copy(item, depth) {
    if (++nodes > maxNodes || depth > 16) throw new TypeError('Probe data exceeds limits');
    if (item === null || typeof item === 'string' || typeof item === 'boolean') return item;
    if (typeof item === 'number') { if (!Number.isFinite(item)) throw new TypeError('Invalid probe number'); return item; }
    if (typeof item !== 'object' || seen.has(item)) throw new TypeError('Invalid probe data');
    seen.add(item);
    if (Array.isArray(item)) {
      if (Object.getPrototypeOf(item) !== Array.prototype) throw new TypeError('Invalid probe array');
      const keys = Reflect.ownKeys(item);
      if (item.length > maxNodes || keys.length !== item.length + 1 || keys.some(key => typeof key === 'symbol' || (key !== 'length' && !/^(0|[1-9][0-9]*)$/.test(key)))) throw new TypeError('Invalid probe array');
      const out = [];
      for (let i = 0; i < item.length; i++) { const d = Object.getOwnPropertyDescriptor(item, String(i)); if (!d || !d.enumerable || !Object.hasOwn(d, 'value')) throw new TypeError('Invalid probe item'); out.push(copy(d.value, depth + 1)); }
      return out;
    }
    const prototype = Object.getPrototypeOf(item);
    if (prototype !== Object.prototype && prototype !== null) throw new TypeError('Invalid probe record');
    const keys = Reflect.ownKeys(item);
    if (keys.length > maxNodes || keys.some(key => typeof key !== 'string')) throw new TypeError('Invalid probe record');
    const out = {};
    for (const key of keys) { const d = Object.getOwnPropertyDescriptor(item, key); if (!d || !d.enumerable || !Object.hasOwn(d, 'value')) throw new TypeError('Invalid probe property'); Object.defineProperty(out, key, { value: copy(d.value, depth + 1), enumerable: true, writable: true, configurable: true }); }
    return out;
  }
  try { const result = copy(value, 0); return encoder.encode(JSON.stringify(result)).length <= maxBytes ? result : null; } catch (_) { return null; }
}
async function readCapabilityGrant(probes, capabilityId, signal) {
  if (typeof probes.getGrantedCapabilities !== 'function') return false;
  const raw = await probes.getGrantedCapabilities({ signal });
  const grants = snapshotProbeData(raw, 64, 4096);
  if (!Array.isArray(grants) || grants.length > 16) return null;
  for (const item of grants) {
    if (!item || Array.isArray(item) || Object.keys(item).length !== 2 || !Object.hasOwn(item, 'id') || !Object.hasOwn(item, 'version') || typeof item.id !== 'string' || !Number.isSafeInteger(item.version)) return null;
  }
  return grants.some(item => item.id === capabilityId && item.version === 1);
}

function createPlatformChecks(probes = {}) {
  const checks = [];
  if (typeof probes.getHostInfo === "function") {
    checks.push({
      id: "host.bridge",
      title: "SYNTAX host bridge",
      category: "host",
      run: async ({ signal }) => {
        const info = await probes.getHostInfo({ signal });
        if (!info || info.available !== true) return { status: "warn", summary: "Host bridge is unavailable." };
        if (info.contractId !== "syntax.plugin-host" || info.protocol !== "syntax.plugin/1") {
          return { status: "warn", summary: "Host contract identifier or protocol does not match the pinned draft." };
        }
        return { status: "pass", summary: "Host bridge reports the expected draft contract." };
      }
    });
  }
  if (typeof probes.getGrantedCapabilities === "function") {
    checks.push({
      id: "permissions.panel",
      title: "Diagnostics panel permission",
      category: "permissions",
      run: async ({ signal }) => {
        const granted = await readCapabilityGrant(probes, "ui.panel.present", signal);
        if (granted === null) return { status: "warn", summary: "Host returned an invalid capability grant list." };
        return granted
          ? { status: "pass", summary: "Information panel capability is granted." }
          : { status: "skip", summary: "Information panel capability is not granted." };
      }
    });
  }
  if (typeof probes.getGrantedCapabilities === "function") {
    checks.push({
      id: "permissions.storage",
      title: "Private plugin storage permission",
      category: "permissions",
      run: async ({ signal }) => {
        const granted = await readCapabilityGrant(probes, "storage.private", signal);
        if (granted === null) return { status: "warn", summary: "Host returned an invalid capability grant list." };
        return granted
          ? { status: "pass", summary: "Private plugin storage capability is granted." }
          : { status: "skip", summary: "Private plugin storage capability is not granted." };
      }
    });
    checks.push({
      id: "permissions.health-summary",
      title: "Host health summary permission",
      category: "permissions",
      run: async ({ signal }) => {
        const granted = await readCapabilityGrant(probes, "health.summary.read", signal);
        if (granted === null) return { status: "warn", summary: "Host returned an invalid capability grant list." };
        return granted
          ? { status: "pass", summary: "Host health summary capability is granted." }
          : { status: "skip", summary: "Host health summary capability is not granted." };
      }
    });
  }
  if (typeof probes.getHealthSummary === "function") {
    checks.push({
      id: "host.health-summary",
      title: "Privacy-filtered host health",
      category: "host",
      run: async ({ signal }) => {
        const granted = await readCapabilityGrant(probes, "health.summary.read", signal);
        if (granted === null) return { status: "warn", summary: "Host returned an invalid capability grant list." };
        if (!granted) return { status: "skip", summary: "Host health summary capability is not granted." };
        const summary = snapshotProbeData(await probes.getHealthSummary({ signal }), 64, 4096);
        const allowedIds = new Set(["browser", "update", "plugin_runtime", "plugin_storage", "network"]);
        const allowedStatuses = new Set(["ok", "degraded", "unavailable", "unknown"]);
        if (!summary || Array.isArray(summary) || Object.keys(summary).length !== 4 || !Object.hasOwn(summary, "checkedAt") || summary.schemaVersion !== 1 || !allowedStatuses.has(summary.overallStatus)
          || !Array.isArray(summary.subsystems) || summary.subsystems.length < 1 || summary.subsystems.length > 5) {
          return { status: "warn", summary: "Host health summary has an invalid shape." };
        }
        const ids = summary.subsystems.map(item => item && item.id);
        if (ids.some(id => !allowedIds.has(id)) || new Set(ids).size !== ids.length
          || summary.subsystems.some(item => !item || !allowedStatuses.has(item.status))) {
          return { status: "warn", summary: "Host health summary contains unsupported subsystem data." };
        }
        const details = summary.subsystems
          .filter(item => item.status !== "ok")
          .map(item => item.id + ": " + item.status);
        const status = summary.overallStatus === "ok" ? "pass"
          : summary.overallStatus === "degraded" ? "warn"
          : summary.overallStatus === "unavailable" ? "fail"
          : "skip";
        return {
          status,
          summary: status === "pass" ? "Host reports all available health checks as operational."
            : "Host health summary reports " + summary.overallStatus + ".",
          details
        };
      }
    });
  }
  if (typeof probes.getStorageEstimate === "function") {
    checks.push({
      id: "storage.quota",
      title: "Plugin storage quota",
      category: "storage",
      run: async ({ signal }) => {
        const granted = await readCapabilityGrant(probes, "storage.private", signal);
        if (granted === null) return { status: "warn", summary: "Host returned an invalid capability grant list." };
        if (!granted) return { status: "skip", summary: "Private plugin storage capability is not granted." };
        const estimate = snapshotProbeData(await probes.getStorageEstimate({ signal }), 8, 512);
        if (!estimate || Array.isArray(estimate) || Object.keys(estimate).length !== 2 || !Number.isFinite(estimate.usageBytes) || !Number.isFinite(estimate.quotaBytes)
          || estimate.usageBytes < 0 || estimate.quotaBytes <= 0 || estimate.usageBytes > estimate.quotaBytes) {
          return { status: "skip", summary: "Storage quota information is unavailable." };
        }
        const ratio = estimate.usageBytes / estimate.quotaBytes;
        return ratio >= 0.9
          ? { status: "warn", summary: "Plugin storage is at least 90% of its reported quota." }
          : { status: "pass", summary: "Plugin storage is below 90% of its reported quota." };
      }
    });
  }
  return Object.freeze(checks.map(check => Object.freeze(check)));
}

module.exports = { createDiagnosticsRunner, createPlatformChecks, STATUSES, MAX_CHECKS };
