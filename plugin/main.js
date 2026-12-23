/*
 * Admin Diagnostics — EXTENZA starter plugin.
 * This is a framework example, not a diagnostics suite.
 *
 * The host injects the frozen `extenza` API. All privileged operations
 * must go through that API and remain subject to host-side permissions.
 */
(() => {
  "use strict";

  const STORAGE_KEY = "sample-settings";

  async function readCurrentPageSummary() {
    return extenza.request("browser.navigation.read", 1, {});
  }

  async function loadSampleSettings() {
    return extenza.request("storage.plugin.read", 1, { key: STORAGE_KEY });
  }

  async function saveSampleSettings(settings) {
    return extenza.request("storage.plugin.write", 1, {
      key: STORAGE_KEY,
      value: settings
    });
  }

  async function onStart() {
    // Minimal example check: read only the host-approved origin summary.
    // No page DOM, cookies, credentials, full URL, or history are requested.
    return readCurrentPageSummary();
  }

  // Convention for a future host lifecycle callback. The current EXTENZA
  // runtime terminates the isolated session on Stop; it does not call this.
  function onStop() {
    // Release plugin-owned timers/listeners here when lifecycle callbacks
    // become part of the versioned host API.
  }

  Object.defineProperty(globalThis, "AdminDiagnosticsPlugin", {
    value: Object.freeze({
      onStart,
      onStop,
      readCurrentPageSummary,
      loadSampleSettings,
      saveSampleSettings
    }),
    writable: false,
    configurable: false
  });

  // Runtime entry point: evaluation starts the sample. A missing grant causes
  // a typed rejection; it never bypasses the native permission broker.
  onStart().catch(() => {
    // Keep failures local and quiet; a real plugin may report a redacted,
    // non-sensitive status through a future approved diagnostics capability.
  });
})();
