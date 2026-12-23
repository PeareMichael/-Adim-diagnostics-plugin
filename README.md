# Admin Diagnostics — EXTENZA sample plugin

A deliberately small starter framework for an EXTENZA plugin. It demonstrates the current package shape, manifest declarations, isolated JavaScript entry point, capability requests, plugin-owned storage, and a lifecycle-hook convention.

It is **not** a complete diagnostics suite and does not add diagnostics features to the browser core.

## Current capabilities demonstrated

- `browser.navigation.read` v1 — reads only the current page's HTTP(S) origin and whether the connection is HTTPS.
- `storage.plugin.read` v1 — reads this plugin's own namespaced value.
- `storage.plugin.write` v1 — writes this plugin's own namespaced value.
- `ui.panel.show` v1 — asks EXTENZA to render a bounded plain-text native information panel; the host does not load plugin HTML.

Every request goes through EXTENZA's native permission broker. Declare only capabilities the plugin needs, explain each reason, and expect requests to be rejected unless the user has granted them.

## Structure

```
manifest.json
plugin/
  main.js
  ui/
    README.md
```

## Runtime and lifecycle

EXTENZA evaluates `plugin/main.js` inside its isolated JavaScriptSandbox runtime and injects a frozen `extenza.request(capabilityId, capabilityVersion, payload)` API.

The version-1 lifecycle contract is host-dispatched:
- The plugin entry point defines a plain object at `globalThis.extenzaPlugin`.
- The host invokes its optional async `onStart()` after the signed entry point has loaded.
- On Stop, the host invokes optional async `onStop()` with a strict two-second deadline, then closes the isolated runtime. Stop callbacks are best-effort and must not rely on host capability requests.
- Missing callbacks are valid. A failed or timed-out start fails the plugin start; a failed or timed-out stop never prevents sandbox termination.

The sample also exposes `AdminDiagnosticsPlugin` as a friendly alias for its developer-facing methods. Its optional `ui.panel.show` request is a constrained native dialog, not a plugin-owned screen. The `plugin/ui/` folder remains a placeholder for any future richer UI contract.

## Try the starter from the EXTENZA app

The repository contains source, not a signed `.extenza` archive. For a local
first run:

1. Open EXTENZA and open **Plugins**.
2. Choose **Create plugin**.
3. Use ID `com.extenza.admin-diagnostics`, name `Admin Diagnostics`, version
   `0.1.0`, and the short description from the manifest.
4. Paste the contents of `plugin/main.js` into the JavaScript entry-point field.
5. Enable **Read current page origin** and **Show host-rendered information
   panels**. Enable plugin storage read/write only if you want to exercise those
   example methods.
6. Choose **Build & install**. EXTENZA signs the package with the device's
   Android Keystore publisher key and installs it locally.
7. Review each requested capability. Grant only what you intend to test, then
   start the plugin. The starter panel should identify the plugin as its source.
   The panel can still appear if navigation access is denied.

This in-app route creates a local publisher identity on that device; it does
not impersonate the sample repository's `com.extenza.samples` publisher. The
repository deliberately contains no private key and no pre-signed archive.

## Publish a GitHub-installable package

For a release asset that can be installed through **Plugins → Install from GitHub link**:

1. Open EXTENZA → Plugins → Create plugin and enter the sample ID, name, version, and description.
2. Paste the current `plugin/main.js` source and select only the capabilities the starter needs.
3. Choose **Build & export**. EXTENZA signs the package with the local Android Keystore and asks where to save the signed ZIP.
4. Upload that exact ZIP as an asset on a GitHub Release in a public repository.
5. In EXTENZA, choose **Install from GitHub link** and paste the public repository or release URL.
6. Review the publisher fingerprint and every requested permission. The downloaded plugin remains disabled until the user confirms the trust and permission decisions.

The signing identity belongs to the device that created the package. A different device must independently review and trust the displayed publisher fingerprint. Never upload a private key or keystore password.

To test only on the current device without publishing, use **Build & install** instead.

## Package and trust

The manifest follows EXTENZA manifest v1. File sizes and SHA-256 digests cover the exact UTF-8 bytes of each payload file. The package validator checks the ZIP structure, manifest, declared capabilities, file inventory, sizes, and hashes.

A valid package is not automatically trusted or runnable. EXTENZA's runtime requires a publisher signature verified against a currently trusted publisher key, and capability grants remain separate. This repository intentionally contains no private signing key and no fabricated signature. Follow the publisher enrollment/signing process in the EXTENZA project before attempting a trusted runtime install.

## Safe extension rules

- Do not access Android APIs, browser cookies, credentials, page DOM, full browsing history, or arbitrary files.
- Do not create a privileged bridge in the open-web WebView.
- Do not add capabilities to the manifest without a real feature need and host support.
- Treat all plugin input and capability results as untrusted.
- Keep diagnostics minimal and redact sensitive values.
- Keep this plugin separate from EXTENZA browser-core code.

## Current status

Starter skeleton only. It demonstrates a single optional native information-panel request, but includes no full diagnostics checks, settings screen, telemetry, network access, or automated signing. Create and sign a test package from the EXTENZA in-app creator; this repository does not contain a private key or signed installable archive.
