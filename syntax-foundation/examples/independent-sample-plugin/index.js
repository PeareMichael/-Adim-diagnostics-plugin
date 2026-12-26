"use strict";

// Independent SYNTAX sample: consumes the reusable diagnostics contract only.
// It does not import, install, or depend on the separate Admin Diagnostics plugin.
const { createDiagnosticsRunner } = require("../../src/diagnostics-core");

function createSamplePluginDiagnostics(options = {}) {
  const configuration = options.configuration;
  const featureProbe = options.featureProbe;
  const checks = [
    {
      id: "sample.configuration",
      title: "Sample plugin configuration",
      category: "feature",
      run: async () => {
        if (!configuration || typeof configuration.enabled !== "boolean") {
          return { status: "warn", summary: "Sample plugin configuration is missing or invalid." };
        }
        return configuration.enabled
          ? { status: "pass", summary: "Sample plugin configuration is enabled." }
          : { status: "skip", summary: "Sample plugin feature is disabled by configuration." };
      }
    },
    {
      id: "sample.feature-ready",
      title: "Sample feature readiness",
      category: "feature",
      run: async ({ signal }) => {
        if (typeof featureProbe !== "function") {
          return { status: "skip", summary: "No feature readiness probe was supplied." };
        }
        const ready = await featureProbe({ signal });
        return ready === true
          ? { status: "pass", summary: "Sample feature reports ready." }
          : { status: "warn", summary: "Sample feature is not ready." };
      }
    }
  ];
  return createDiagnosticsRunner({
    checks,
    timeoutMs: options.timeoutMs === undefined ? 3000 : options.timeoutMs
  });
}

module.exports = { createSamplePluginDiagnostics };
