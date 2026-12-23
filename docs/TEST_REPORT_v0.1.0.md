# Admin Diagnostics v0.1.0 — Test Report

**Source branch:** \`work/v0.1-diagnostics-starter\`  
**Test environment:** Node.js v22.16.0  
**Device installation:** Not yet performed  
**Signed package:** Not yet created; signing must occur through EXTENZA on the owner's device.

## Automated test results

Command: \`npm test\`

- 9 tests passed
- 0 tests failed
- Covers manifest identity and compatibility, least-privilege capability declaration, payload hashes/sizes, lifecycle callbacks, four baseline checks, panel invocation, denied-permission handling, missing host bridge handling, stop behaviour, and absence of selected sensitive browser/network API calls.

Command: \`npm run validate\`

- Passed
- Two declared payload files validated.
- File sizes and SHA-256 hashes match.
- Capability inventory confirms only \`ui.panel.show\`.

## Verification boundaries

These results are local automated source tests and package-manifest validation only. They do not prove installation, signing, publisher trust, or runtime operation on a physical Android device. Those remain pending the owner's local **Build & install** test in EXTENZA.

## Known limitations

- EXTENZA v1 exposes a bounded native information panel, not a custom HTML dashboard.
- The installed host's exact API version is not exposed to plugins; the report states this limitation.
- The starter has four baseline checks, not the full shared diagnostics engine.
- No APK changes were required or made.
