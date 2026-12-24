# EXTENZA Admin Diagnostics v0.1.0 — Working Starter

This is the first working Admin Diagnostics milestone. It provides four baseline checks, a normalized result format, safe startup/stop behaviour, and a bounded native information-panel report.

## What it checks

- EXTENZA host capability bridge availability.
- Embedded plugin identity and semantic version.
- Whether the host invoked the plugin start lifecycle callback.
- Whether the starter's requested capability scope remains limited to `ui.panel.show`.

It also reports the declared EXTENZA API compatibility range. The current EXTENZA v1 plugin API does not expose the installed host's exact API version, so the plugin does not pretend to measure it.

## Privacy and permissions

The only requested capability is `ui.panel.show` v1. The plugin does not request navigation, storage, network, history, page DOM, cookies, credentials, arbitrary files, or device information. Diagnostic results are displayed through the host's plain-text native information panel. If the user denies that capability, startup continues and the report remains available to the runtime caller.

## Automated validation

Requires Node.js 20 or later; no third-party packages are needed.

```sh
npm test
npm run validate
```

GitHub Actions runs both checks on changes to the plugin source, manifest, scripts, and tests. These checks validate the source repository; they do not create a signed EXTENZA package.

## Install directly from GitHub in EXTENZA

EXTENZA's GitHub installer installs a **signed plugin ZIP attached to a GitHub Release**. It cannot install the repository's source-code ZIP or a raw JavaScript file.

The release workflow for this plugin is:

1. Keep the source, manifest, tests, and documentation in this repository.
2. On the target device, use EXTENZA's existing local publisher identity to create and export the signed plugin ZIP. The package must use the same plugin ID and approved `ui.panel.show` v1 capability.
3. Attach that exact signed ZIP as an asset to a GitHub Release in this repository. Do not upload a private key or keystore.
4. In EXTENZA, open Plugins → **Install from GitHub link** and paste this repository URL or the release URL: `https://github.com/PeareMichael/-Adim-diagnostics-plugin`.
5. Review the publisher fingerprint and capability request. Installation remains disabled until the user completes the host's trust and permission steps.

The source repository URL becomes installable only after a compatible signed ZIP release asset exists. A GitHub-generated source archive is not an installable package. Publishing a public release is a separate action and must be explicitly approved.

## Current limitations

- This is a starter diagnostics release, not the complete diagnostics engine or security suite.
- The host v1 UI is a native information panel, not a custom dashboard or HTML screen.
- Exact installed host API version is not exposed to plugins.
- Automated tests do not substitute for installation and runtime testing on the target Android device.
