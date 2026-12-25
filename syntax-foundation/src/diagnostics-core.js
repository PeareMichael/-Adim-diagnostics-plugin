"use strict";

const STATUSES = Object.freeze(["pass", "warn", "fail", "skip"]);
const ID_PATTERN = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
const MAX_SUMMARY_LENGTH = 240;
const MAX_DETAILS = 12;
const MAX_DETAIL_LENGTH = 240;

function boundedText(value, maxLength, fallback) {
  if (typeof value !== "string") return fallback;
  const clean = value.replace(/[\\u0000-\\u001f\\u007f]/g, " ").trim();
  return clean ? clean.slice(0, maxLength) : fallback;
}

function normalizeResult(check, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { id: check.id, status: "fail", summary: "Check returned an invalid result.", details: [] };
  }
  if (!STATUSES.includes(value.status)) {
    return { id: check.id, status: "fail", summary: "Check returned an unsupported status.", details: [] };
  }
  const details = Array.isArray(value.details)
    ? value.details.slice(0, MAX_DETAILS).map(item => boundedText(item, MAX_DETAIL_LENGTH, "")).filter(Boolean)
    : [];
  return {
    id: check.id,
    status: value.status,
    summary: boundedText(value.summary, MAX_SUMMARY_LENGTH, "Check completed without a summary."),
    details
  };
}

function createDiagnosticsRunner(options = {}) {
  const checks = options.checks;
  const timeoutMs = options.timeoutMs === undefined ? 3000 : options.timeoutMs;

  if (!Array.isArray(checks)) throw new TypeError("checks must be an array");
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30000) {
    throw new RangeError("timeoutMs must be an integer between 1 and 30000");
  }

  const byId = new Map();
  for (const check of checks) {
    if (!check || typeof check !== "object"
      || typeof check.id !== "string" || !ID_PATTERN.test(check.id)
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

  async function runOne(check) {
    const controller = new AbortController();
    let timeout;
    try {
      const outcome = await Promise.race([
        Promise.resolve().then(() => check.run(Object.freeze({ signal: controller.signal }))),
        new Promise((_, reject) => {
          timeout = setTimeout(() => {
            controller.abort();
            reject(new Error("DIAGNOSTIC_TIMEOUT"));
          }, timeoutMs);
        })
      ]);
      return normalizeResult(check, outcome);
    } catch (error) {
      const timedOut = error && error.message === "DIAGNOSTIC_TIMEOUT";
      return {
        id: check.id,
        status: "fail",
        summary: timedOut ? "Check timed out." : "Check failed unexpectedly.",
        details: []
      };
    } finally {
      if (timeout) clearTimeout(timeout);
      controller.abort();
    }
  }

  async function run(options = {}) {
    const requested = options.ids === undefined ? Array.from(byId.keys()) : options.ids;
    if (!Array.isArray(requested) || requested.some(id => typeof id !== "string")) {
      throw new TypeError("ids must be an array of check identifiers");
    }
    const unique = new Set(requested);
    if (unique.size !== requested.length) throw new Error("Duplicate requested check id");
    for (const id of requested) {
      if (!byId.has(id)) throw new Error("Unknown diagnostic check id: " + id);
    }

    const results = [];
    for (const id of requested) results.push(await runOne(byId.get(id)));

    const counts = { pass: 0, warn: 0, fail: 0, skip: 0 };
    for (const result of results) counts[result.status] += 1;
    return Object.freeze({
      schema: "syntax.diagnostics-result/0.1.0-draft",
      checkedAt: new Date().toISOString(),
      results: Object.freeze(results),
      counts: Object.freeze(counts),
      overallStatus: counts.fail > 0 ? "fail"
        : counts.warn > 0 ? "warn"
        : counts.pass > 0 ? "pass"
        : "skip"
    });
  }

  return Object.freeze({ run, checkIds: Object.freeze(Array.from(byId.keys())) });
}

module.exports = { createDiagnosticsRunner, STATUSES };
