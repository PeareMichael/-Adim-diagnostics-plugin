# EXTENZA Admin Diagnostics — Development Progress

**Current milestone:** v0.1.0 — Working Starter  
**Status:** Source implementation and automated validation complete; owner device-install test pending.  
**Working branch:** \`work/v0.1-diagnostics-starter\`  
**Base branch:** \`main\`  
**No EXTENZA APK changes:** Required or made.

## Verified baseline

- Admin Diagnostics repository default branch: \`main\`.
- EXTENZA host contract inspected on \`feature/github-link-plugin-install\`.
- Existing plugin was a sample skeleton demonstrating navigation, storage and a native information panel.
- EXTENZA v1 exposes a single bounded native information-panel UI contribution; it does not expose arbitrary plugin HTML or a custom dashboard API.
- The installed host's exact API version is not exposed to plugin code.
- The plugin runtime is isolated, host-dispatched through \`globalThis.extenzaPlugin.onStart/onStop\`, and privileged operations pass through the native permission broker.

## v0.1.0 implementation

- Replaced the sample feature demonstration with four baseline diagnostics checks.
- Added normalized \`pass\`, \`warn\`, \`fail\`, and \`skip\` statuses.
- Added a native text report through \`ui.panel.show\`.
- Reduced requested capabilities to \`ui.panel.show\` only.
- Added safe behaviour when the capability is denied or the host bridge is unavailable.
- Added Node.js tests and a manifest size/SHA-256 validator.
- Documented local device signing and installation steps.

## Test evidence

Environment: Node.js v22.16.0.

- \`npm test\`: 9 passed, 0 failed.
- \`npm run validate\`: passed; two declared payload files match manifest sizes and SHA-256 digests; capability inventory contains only \`ui.panel.show\`.

## Not yet verified

- Build & install using EXTENZA on the owner's Android device.
- Publisher fingerprint and local signing flow.
- Runtime display of the native information panel on-device.
- Uninstall behaviour on-device.

The source bundle is not a signed installable EXTENZA package. The device-local Plugin Creator must sign the package using the owner's Android Keystore. No private key is requested or stored.

## Next action

Owner installs v0.1.0 using EXTENZA → Plugins → Create plugin, grants only \`ui.panel.show\`, and tests plugin startup and the four-check panel. Record the result before beginning v0.2.
