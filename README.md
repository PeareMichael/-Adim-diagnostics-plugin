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

## Install for personal use in EXTENZA

This repository contains the EXTENZA source plus a public GitHub Release v0.1.0 ZIP asset. Audit note (24 December 2026): the ZIP is unsigned, has not been verified by installation on a physical device, and its release tag points to a different commit from the starter branch source used by the packaging workflow. Treat the asset as an unverified EXTENZA test package until its provenance and device-install path are independently checked. It is not a SYNTAX package.

The current EXTENZA development branch adds support for structurally validated unsigned packages. Once that host build has passed its tests, the personal-use ZIP can be imported locally through Plugins → **Import plugin**. EXTENZA checks the archive structure and every declared payload hash, then displays a package and capability review.

**Unsigned-package limitation:** the package's publisher name and ID are claims in its manifest; they are not cryptographically authenticated. Review the source before installing. Installation does not enable or run the plugin. Capability grants are separate, user-controlled decisions, and the plugin remains disabled until explicitly enabled.

The **Install from GitHub link** route requires a compatible plugin ZIP attached to a GitHub Release. A repository URL, GitHub-generated source archive, or raw JavaScript file is not itself an installable plugin package. Do not treat this source repository URL as an install link until a compatible release asset exists.

No signing keys, APK signing, public release, or publisher-key enrolment are required for this unsigned personal-use package. Do not add credentials or private keys to this repository.

## Current limitations

- This is a starter diagnostics release, not the complete diagnostics engine or security suite.
- The host v1 UI is a native information panel, not a custom dashboard or HTML screen.
- Exact installed host API version is not exposed to plugins.
- Automated tests do not substitute for installation and runtime testing on the target Android device.
