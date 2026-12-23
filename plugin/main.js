/*
 * Admin Diagnostics v0.1.0 — Working Starter
 *
 * This release provides a small, real diagnostics entry point. It deliberately
 * uses only the EXTENZA v1 native information-panel capability. It does not
 * inspect browsing history, page contents, cookies, credentials, files, or
 * device-private information.
 */
(() => {
  "use strict";

  const PLUGIN = Object.freeze({
    id: "com.extenza.admin-diagnostics",
    name: "Admin Diagnostics",
    version: "0.1.0",
    hostApiMinimum: "1.0.0",
    hostApiMaximumExclusive: "2.0.0"
  });

  // The panel is the only capability needed by this starter release.
  // Capability grants remain host-owned and default-off in EXTENZA.
  const REQUESTED_CAPABILITIES = Object.freeze(["ui.panel.show"]);
  const PANEL_CAPABILITY = "ui.panel.show";
  const PANEL_CAPABILITY_VERSION = 1;
  const state = { started: false, stopped: false, lastReport: null };

  function result(id, status, summary, details) {
    return Object.freeze({
      id,
      status,
      summary,
      details: Array.isArray(details) ? details.slice(0, 3) : []
    });
  }

  function isValidPluginId(value) {
    return typeof value === "string" &&
      /^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9-]*){2,}$/.test(value);
  }

  function isSemanticVersion(value) {
    return typeof value === "string" &&
      /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value);
  }

  function hasHostBridge() {
    return typeof globalThis.extenza === "object" &&
      globalThis.extenza !== null &&
      typeof globalThis.extenza.request === "function";
  }

  const checks = Object.freeze([
    Object.freeze({
      id: "starter.host-bridge",
      title: "Host capability bridge",
      category: "runtime",
      run: () => hasHostBridge()
        ? result("starter.host-bridge", "pass", "EXTENZA's host capability bridge is available.")
        : result("starter.host-bridge", "fail", "The EXTENZA host capability bridge is unavailable.")
    }),
    Object.freeze({
      id: "starter.plugin-identity",
      title: "Plugin identity",
      category: "configuration",
      run: () => isValidPluginId(PLUGIN.id) && PLUGIN.name.length > 0 &&
        isSemanticVersion(PLUGIN.version)
        ? result("starter.plugin-identity", "pass", "The starter's embedded plugin identity and version are valid.")
        : result("starter.plugin-identity", "fail", "The starter's embedded plugin identity or version is invalid.")
    }),
    Object.freeze({
      id: "starter.lifecycle",
      title: "Plugin lifecycle",
      category: "runtime",
      run: () => state.started && !state.stopped
        ? result("starter.lifecycle", "pass", "The host successfully invoked the plugin start callback.")
        : result("starter.lifecycle", "warn", "The plugin start callback has not completed.")
    }),
    Object.freeze({
      id: "starter.permission-scope",
      title: "Requested capability scope",
      category: "security",
      run: () => REQUESTED_CAPABILITIES.length === 1 &&
        REQUESTED_CAPABILITIES[0] === PANEL_CAPABILITY
        ? result("starter.permission-scope", "pass", "The starter requests only its host-rendered information-panel capability.")
        : result("starter.permission-scope", "fail", "The starter capability declaration is broader than its approved scope.")
    })
  ]);

  function runChecks() {
    const results = checks.map((check) => {
      try {
        const value = check.run();
        if (!value || !["pass", "warn", "fail", "skip"].includes(value.status)) {
          return result(check.id, "fail", "The check returned an invalid result.");
        }
        return value;
      } catch (_) {
        return result(check.id, "fail", "The check could not complete safely.");
      }
    });
    const counts = results.reduce((total, item) => {
      total[item.status] += 1;
      return total;
    }, { pass: 0, warn: 0, fail: 0, skip: 0 });
    const report = {
      plugin: { id: PLUGIN.id, name: PLUGIN.name, version: PLUGIN.version },
      hostCompatibility: {
        declaredRange: ">= " + PLUGIN.hostApiMinimum + " and < " + PLUGIN.hostApiMaximumExclusive,
        actualHostVersion: "not exposed by the current EXTENZA v1 plugin API"
      },
      counts,
      results
    };
    state.lastReport = report;
    return report;
  }

  function formatReport(report) {
    const lines = [
      "Version " + PLUGIN.version,
      report.counts.pass + " passed · " + report.counts.warn + " warnings · " +
        report.counts.fail + " failed · " + report.counts.skip + " not tested",
      ""
    ];
    report.results.forEach((item) => {
      const label = item.status.toUpperCase();
      lines.push(label + " — " + item.id);
      lines.push(item.summary);
    });
    lines.push("");
    lines.push("Host compatibility: declared for API 1.x. The installed host's exact API version is not exposed to plugins.");
    lines.push("No browsing history, page content, cookies, credentials or personal data were collected.");
    return lines.join("\n").slice(0, 1150);
  }

  async function showReport(report) {
    if (!hasHostBridge()) return { status: "unavailable" };
    try {
      const response = await globalThis.extenza.request(
        PANEL_CAPABILITY,
        PANEL_CAPABILITY_VERSION,
        { title: "Admin Diagnostics v0.1", message: formatReport(report) }
      );
      return response && response.shown === true
        ? { status: "shown" }
        : { status: "unconfirmed" };
    } catch (_) {
      // Permission denial or unavailable host UI must not crash plugin startup.
      return { status: "unavailable" };
    }
  }

  async function onStart() {
    state.started = true;
    state.stopped = false;
    const report = runChecks();
    report.display = await showReport(report);
    return report;
  }

  function onStop() {
    state.stopped = true;
    state.started = false;
    // No timers, listeners, or background work are created by this release.
  }

  const pluginApi = Object.freeze({
    onStart,
    onStop,
    runChecks,
    getLastReport: () => state.lastReport,
    getMetadata: () => ({ ...PLUGIN })
  });

  Object.defineProperty(globalThis, "extenzaPlugin", {
    value: pluginApi,
    writable: false,
    configurable: false
  });
})();
