"use strict";

const REQUIRED_CAPABILITY = "ui.panel.present";
const MAX_PANEL_TITLE = 80;
const MAX_PANEL_BODY = 1200;
const STATUSES = new Set(["pass", "warn", "fail", "skip"]);

function cleanText(value, maxLength, fallback = "") {
  if (typeof value !== "string") return fallback;
  let clean = "";
  for (const character of value.slice(0, maxLength * 4)) {
    const code = character.charCodeAt(0);
    clean += code < 32 || code === 127 ? " " : character;
    if (clean.length >= maxLength) break;
  }
  return clean.trim();
}

function formatReport(report) {
  if (!report || !report.counts || !Array.isArray(report.results)
    || !STATUSES.has(report.overallStatus)) {
    throw new TypeError("A normalized diagnostics report is required");
  }
  const computed = { pass: 0, warn: 0, fail: 0, skip: 0 };
  if (report.results.length > 128) throw new TypeError("Diagnostics report exceeds the result limit");
  for (const result of report.results) {
    if (!result || typeof result.id !== "string"
      || !/^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/.test(result.id)
      || !STATUSES.has(result.status)) {
      throw new TypeError("Diagnostics report contains an invalid result");
    }
    computed[result.status] += 1;
  }
  for (const key of ["pass", "warn", "fail", "skip"]) {
    if (!Number.isSafeInteger(report.counts[key]) || report.counts[key] < 0
      || report.counts[key] !== computed[key]) {
      throw new TypeError("Diagnostics report counts do not match its results");
    }
  }
  const expectedOverall = computed.fail > 0 ? "fail"
    : computed.warn > 0 ? "warn"
    : computed.pass > 0 ? "pass"
    : "skip";
  if (report.overallStatus !== expectedOverall) {
    throw new TypeError("Diagnostics report overall status does not match its results");
  }
  const lines = [
    "Diagnostics: " + report.overallStatus.toUpperCase(),
    "Passed: " + report.counts.pass + " | Warnings: " + report.counts.warn,
    "Failed: " + report.counts.fail + " | Skipped: " + report.counts.skip
  ];
  for (const result of report.results.slice(0, 8)) {
    if (!result || typeof result.id !== "string" || !STATUSES.has(result.status)) continue;
    const id = cleanText(result.id, 96, "unknown.check");
    const summary = cleanText(result.summary, 180, "No summary supplied.");
    lines.push(id + ": " + result.status + " — " + summary);
  }
  return lines.join("\n").slice(0, MAX_PANEL_BODY);
}

function createHostPanelReporter(options = {}) {
  const request = options.request;
  const hasPanelGrant = Array.isArray(options.grantedCapabilities)
    && options.grantedCapabilities.some(item => item
      && item.id === REQUIRED_CAPABILITY && item.version === 1);
  if (typeof request !== "function") throw new TypeError("request must be a host broker function");

  return Object.freeze({
    async present(report) {
      if (!hasPanelGrant) {
        return Object.freeze({ status: "unavailable", reason: "capability_not_granted" });
      }
      const panelTitle = cleanText(options.title || "SYNTAX Diagnostics", MAX_PANEL_TITLE, "SYNTAX Diagnostics");
      const params = Object.freeze({
        title: panelTitle,
        body: formatReport(report),
        severity: report.counts.fail > 0 ? "error"
          : report.counts.warn > 0 ? "warning"
          : report.counts.pass > 0 ? "success"
          : "info",
        actions: Object.freeze([])
      });
      try {
        const result = await request("ui.panel.present", params);
        if (!result || result.presentation !== "accepted"
          || typeof result.panelId !== "string"
          || result.panelId.length < 1 || result.panelId.length > 64
          || !/^[A-Za-z0-9._-]+$/.test(result.panelId)) {
          return Object.freeze({ status: "unavailable", reason: "invalid_host_response" });
        }
        return Object.freeze({ status: "shown", panelId: result.panelId });
      } catch (error) {
        const code = error && typeof error.code === "string" ? error.code : "HOST_UNAVAILABLE";
        return Object.freeze({
          status: "unavailable",
          reason: code === "PERMISSION_DENIED" ? "permission_denied" : "host_unavailable"
        });
      }
    }
  });
}

module.exports = { createHostPanelReporter, formatReport };
