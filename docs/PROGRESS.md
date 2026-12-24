# EXTENZA Admin Diagnostics — Development Progress

**Current milestone:** v0.1.0 — Working Starter  
**Status:** Source checks and strict manifest validation pass in GitHub Actions; owner device-install test pending.  
**Working branch:** `work/v0.1-diagnostics-starter`  
**Verified source commit:** `cbcf5de6a926e19291facd1162eed33e841c3de9`  
**Base branch:** `main`  
**No EXTENZA APK changes:** None made from this plugin repository.

## Verified baseline

- EXTENZA host contract inspected on `feature/github-link-plugin-install`.
- EXTENZA v1 exposes a bounded native information-panel UI contribution; it does not expose arbitrary plugin HTML or a custom dashboard API.
- The installed host's exact API version is not exposed to plugin code.
- The plugin runtime is isolated, host-dispatched through `globalThis.extenzaPlugin.onStart/onStop`, and privileged operations pass through the native permission broker.
- Admin Diagnostics remains an independent plugin and does not require changes to the browser core merely to run its source checks.

## v0.1.0 implementation and hardening

- Four baseline checks with normalized `pass`, `warn`, `fail`, and `skip` statuses.
- Native text report through `ui.panel.show` only.
- Graceful behaviour when the capability is denied or the host bridge is unavailable.
- Strict source manifest validation for required metadata, semantic versions, API compatibility, publisher identity, capability scope, entry inventory, file hashes, symlinks and path traversal.
- Corrected the UI documentation file and its manifest byte/hash record.
- Added regression tests for malformed publisher metadata, path traversal, and missing entry inventory.
- Added GitHub Actions to run source tests and manifest validation on the working branch.

## Test evidence

GitHub Actions run [51479781505](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51479781505), source commit `cbcf5de6a926e19291facd1162eed33e841c3de9`:

- `npm test`: 13 passed, 0 failed.
- `npm run validate`: passed.
- Manifest inventory: two payload files validated, including exact size and SHA-256.
- Capability inventory: only `ui.panel.show` v1.

## Not yet verified

- Build/export of the signed plugin ZIP on the owner's Android device.
- Publisher fingerprint and local signing continuity.
- Installation through EXTENZA's GitHub link installer using a published signed release asset.
- Publisher trust and capability approval on-device.
- Runtime display of the native information panel and uninstall behaviour on-device.

The source bundle is not a signed installable EXTENZA package. A device-trusted package must be signed locally with the owner's existing Android Keystore identity. No private key is requested or stored. No GitHub release has been created or published.

## Next action

Complete the approved local signing/export step on the target device, then validate the exact signed ZIP before any public release is considered. Public release publication still requires explicit approval.
