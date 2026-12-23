# EXTENZA Admin Diagnostics v0.1.0 — Working Starter

This is the first working Admin Diagnostics milestone. It provides four baseline checks, a normalized result format, safe startup/stop behaviour, and a bounded native information-panel report.

## What it checks

- EXTENZA host capability bridge availability.
- Embedded plugin identity and semantic version.
- Whether the host invoked the plugin start lifecycle callback.
- Whether the starter's requested capability scope remains limited to \`ui.panel.show\`.

It also reports the declared EXTENZA API compatibility range. The current EXTENZA v1 plugin API does not expose the installed host's exact API version, so the plugin does not pretend to measure it.

## Privacy and permissions

The only requested capability is \`ui.panel.show\` v1. The plugin does not request navigation, storage, network, history, page DOM, cookies, credentials, arbitrary files, or device information. Diagnostic results are displayed through the host's plain-text native information panel. If the user denies that capability, startup continues and the report remains available to the runtime caller.

## Automated tests

Requires Node.js 20 or later; no third-party packages are needed.

\`\`\`sh
npm test
npm run validate
\`\`\`

## Install on the current device

The repository contains source and tests, not a signed installable EXTENZA package. To create a trusted local test install:

1. Open EXTENZA → Plugins → Create plugin.
2. Enter ID \`com.extenza.admin-diagnostics\`, name \`Admin Diagnostics\`, version \`0.1.0\`, and the description in \`manifest.json\`.
3. Paste \`plugin/main.js\` into the JavaScript entry-point field.
4. Enable only **Show host-rendered information panels** (\`ui.panel.show\`).
5. Choose **Build & install**. EXTENZA signs locally using the Android Keystore publisher identity on your device.
6. Review the publisher fingerprint and capability request, then start the plugin.

Never upload or share the private signing key or keystore password. A signed production GitHub release is a separate step and requires explicit release approval.

## Current limitations

- The host v1 UI is a native information panel, not a custom dashboard or HTML screen.
- Exact installed host API version is not exposed to plugins.
- This is a starter diagnostics release, not the complete diagnostics engine or security suite.
- Automated tests do not substitute for installation and runtime testing on your device.
