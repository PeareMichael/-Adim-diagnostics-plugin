# EXTENZA Admin Diagnostics — Development Progress

**Current milestone:** v0.1.0 — Working Starter  
**Status:** Source checks and strict manifest validation pass in GitHub Actions; owner device-install test pending.  
**Working branch:** `work/v0.1-diagnostics-starter`  
**Verified source commit:** `b2dcf456322842831b166b6901171f2bfcd3ca3e`  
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
- Added regression tests for malformed publisher metadata, path traversal, missing entry inventory, symlinked payload directories and symlinked manifests.
- Added GitHub Actions to run source tests and manifest validation on the working branch.

## Test evidence

GitHub Actions run [51480341164](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51480341164), source commit `b2dcf456322842831b166b6901171f2bfcd3ca3e`:

- `npm test`: 15 passed, 0 failed.
- `npm run validate`: passed.
- Manifest inventory: two payload files validated, including exact size and SHA-256.
- Capability inventory: only `ui.panel.show` v1.

## Not yet verified

- Build/export of the signed plugin ZIP on the owner's Android device.
- Publisher fingerprint and local signing continuity.
- Installation through EXTENZA's GitHub link installer using a published signed release asset.
- Publisher trust and capability approval on-device.
- Runtime display of the native information panel and uninstall behaviour on-device.

The source bundle is not a signed installable EXTENZA package. A device-trusted package must be signed locally with the owner's existing Android Keystore identity. No private key is requested or stored. A public v0.1.0 ZIP release asset now exists, but it is unsigned, has not been device-installed, and its tag does not identify the commit used to build the asset.

## Next action

Do not sign, replace, withdraw or publish another release without the owner's explicit approval. First reconcile the existing v0.1.0 release/tag provenance discrepancy and decide the intended handling of the already-public unsigned asset. Physical-device installation and publisher trust remain unverified.


---

## SYNTAX audit note — 24 December 2026

This is a cross-project audit note, not a change to the EXTENZA v0.1.0 acceptance status.

- The repository has two divergent branches: `main` at `912cae4bca2606c4cecb1f22cd50479dbed61658` and `work/v0.1-diagnostics-starter` at `a9da4d9f6be6606c5fe82a4195b60702e340f579` (31 commits ahead, one behind; merge base `656d36cbb29460c15a8d19273ce935760df66e58`).
- Validation run [51480341164](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51480341164) passed on `b2dcf456322842831b166b6901171f2bfcd3ca3e`; the recorded result is 15 tests passed and package validation passed.
- Release workflow run [51502255745](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51502255745) passed on starter HEAD `a9da4d9f6be6606c5fe82a4195b60702e340f579`. GitHub now lists release `v0.1.0` with ZIP asset `Admin-Diagnostics-plugin.zip` (3,394 bytes; SHA-256 `b6710c1937bc6c6623c68ad445aad07081811a1bbeadc166a4ed3a51c3443f9c`).
- The release tag points to `656d36cbb29460c15a8d19273ce935760df66e58`, not the starter commit from which the ZIP was built. The workflow did not pin the tag to `GITHUB_SHA`. Treat this as a release-provenance discrepancy; do not claim the ZIP is reproducibly represented by the tag.
- The release is described as EXTENZA Admin Diagnostics. It is not signed or verified as installed on a physical device by the inspected evidence. It is not a SYNTAX plugin.
- Earlier statements in this progress record and README that no public release asset exists are superseded for the current date. The release asset's existence does not change the pending device/signature/trust checks.
- No branch was merged, no EXTENZA code was changed for SYNTAX, and no signing/key operation was performed during the audit.
