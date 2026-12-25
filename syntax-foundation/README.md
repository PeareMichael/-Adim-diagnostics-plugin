# SYNTAX Diagnostics Foundation (prototype)

**Version:** 0.1.0-draft  
**Host contract reference:** `PeareMichael/Syntax` commit `4daa91791995facc8a329270ec3be495f3f05bfe`  
**Contract:** `syntax.plugin-host 0.1.0-draft`  
**Status:** Source-level prototype only. Not an installable or signed plugin.

## What exists in this package

- A reusable check registry and runner.
- Stable plugin-scoped check identifiers.
- Normalized outcomes: `pass`, `warn`, `fail`, `skip`.
- Sequential execution, bounded wait time, abort signalling and per-check failure isolation.
- Redacted generic failure messages and bounded output.
- A host-panel adapter that requires an explicit `ui.panel.present` grant and emits display-only panels with `actions: []`.
- Node built-in tests for the core and host adapter.

## Important contract boundary

The SYNTAX host contract is still a draft. The runtime identifier `syntax-js-sandbox` is proposed and unverified. The host's health summary is not the diagnostics result schema; this package defines its own separately versioned draft result model. This prototype does not claim host compatibility, sandbox isolation, package admission, publisher trust, ZIP safety, Android runtime operation or physical-device validation.

The host adapter expects the host broker to be injected by a future verified runtime. It does not create a bridge, grant permissions, access browser internals or call undocumented APIs.

## Run tests

From this directory:

```sh
npm test
```

## Deliberately not included

- No plugin manifest or publisher identity has been assigned.
- No signing key, signature, package ZIP or release asset.
- No automatic repair, telemetry, network, filesystem, page DOM, cookies, credentials or browsing-history access.
- No direct integration with EXTENZA runtime or code.
- No merge, reset or deletion of the existing repository branches.

## Next gates

1. Owner acceptance and threat review of the browser-owned host contract.
2. Independent JSON Schema and semantic contract validation.
3. Hostile ZIP corpus and trusted publisher design.
4. Runtime broker and JavaScriptSandbox proof on supported Android devices.
5. A separately approved SYNTAX plugin identity and manifest.
6. Cross-repository fixture tests and real-browser integration.
