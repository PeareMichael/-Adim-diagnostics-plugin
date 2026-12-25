"use strict";

const REQUIRED_CAPABILITY = "ui.panel.present";
const MAX_PANEL_TITLE = 80;
const MAX_PANEL_BODY = 1200;

function cleanText(value, maxLength) {
  return String(value).replace(/[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]/g, " ").trim().slice(0, maxLength);
}

function formatReport(report) {
  if (!report || !report.counts || !Array.isArray(report.results)) {
    throw new TypeError("A normalized diagnostics report is required");
  }
  const counts = report.counts;
  const lines = [
    "Diagnostics: " + report.overallStatus.toUpperCase(),
    "Passed: " + counts.pass + " | Warnings: " + counts.warn,
    "Failed: " + counts.fail + " | Skipped: " + counts.skip
  ];
  for (const result of report.results.slice(0, 8)) {
    lines.push(result.id + ": " + result.status + " — " + result.summary);
  }
  return cleanText(lines.join("\\n"), MAX_PANEL_BODY);
}

function createHostPanelReporter(options = {}) {
  const request = options.request;
  const grantedCapabilities = new Set(options.grantedCapabilities || []);
  if (typeof request !== "function") throw new TypeError("request must be a host broker function");

  return Object.freeze({
    async present(report) {
      if (!grantedCapabilities.has(REQUIRED_CAPABILITY)) {
        return Object.freeze({ status: "unavailable", reason: "capability_not_granted" });
      }
      const params = Object.freeze({
        title: cleanText(options.title || "SYNTAX Diagnostics", MAX_PANEL_TITLE),
        body: formatReport(report),
        severity: report.counts.fail > 0 ? "error"
          : report.counts.warn > 0 ? "warning"
          : "success",
        actions: Object.freeze([])
      });
      try {
        const result = await request("ui.panel.present", params);
        if (!result || result.presentation !== "accepted" || typeof result.panelId !== "string") {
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
