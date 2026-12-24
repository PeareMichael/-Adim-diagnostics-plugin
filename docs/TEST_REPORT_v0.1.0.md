# Admin Diagnostics v0.1.0 — Test Report

**Source branch:** `work/v0.1-diagnostics-starter`  
**Verified source commit:** `cbcf5de6a926e19291facd1162eed33e841c3de9`  
**Test environment:** GitHub Actions, Ubuntu, Node.js 20  
**Device installation:** Not yet performed  
**Signed package:** Not yet created; signing must occur through EXTENZA on the owner's device.

## Automated test results

GitHub Actions run [51479781505](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51479781505):

Command: `npm test`

- 13 tests passed
- 0 tests failed
- Covers manifest identity and compatibility, least-privilege capability declaration, payload hashes/sizes, lifecycle callbacks, four baseline checks, panel invocation, denied-permission handling, missing host bridge handling, stop behaviour, selected sensitive browser/network API exclusions, strict publisher metadata, path traversal rejection, and entry-point inventory.

Command: `npm run validate`

- Passed.
- Two declared payload files validated against exact byte sizes and SHA-256 digests.
- Metadata, API compatibility range, publisher identity, entry point, dependency list, data schema version and capability scope validated.
- Symlink and unsafe path checks enforced.
- Capability inventory confirms only `ui.panel.show` v1.

## Verification boundaries

These results are automated source tests and source-manifest validation only. They do not prove package signing, installation, publisher trust, or runtime operation on a physical Android device. Those remain pending the owner's local signing/export step and subsequent GitHub-link installation test.

## Known limitations

- EXTENZA v1 exposes a bounded native information panel, not a custom HTML dashboard.
- The installed host's exact API version is not exposed to plugins; the report states this limitation.
- The starter has four baseline checks, not the full shared diagnostics engine.
- No APK changes were required or made by this plugin-source milestone.
- No signed ZIP or public GitHub Release asset exists yet.
