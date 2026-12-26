# SYNTAX Diagnostics Foundation (prototype)

**Version:** 0.1.0-draft  
**Host contract reference:** `PeareMichael/Syntax` commit `4daa91791995facc8a329270ec3be495f3f05bfe`  
**Contract:** `syntax.plugin-host 0.1.0-draft`  
**Status:** Source-level prototype only. Not an installable or signed plugin.

**Project boundary:** This is the SYNTAX Device 2 workstream, not the separate EXTENZA Admin Diagnostics sample in the repository root. See [PROJECT_IDENTITY.md](PROJECT_IDENTITY.md) for the authoritative directory and identity boundary.

## Foundation

- Reusable check registry and sequential diagnostics runner.
- Stable check IDs; maximum 128 checks per run.
- Normalized outcomes: `pass`, `warn`, `fail`, `skip`.
- Per-check deadline (1–30,000 ms), cooperative abort signalling and per-check failure isolation.
- Caller cancellation; unstarted checks are recorded as skipped.
- Bounded, sanitized, immutable results and aggregate status/count invariants.
- Injected platform probes for host bridge, panel/storage/health permissions, privacy-filtered host health and plugin storage quota. Storage and health probes require their exact v1 grants and do not call host APIs directly.
- Display-only host panel adapter requiring explicit `ui.panel.present` grant and always sending `actions: []`.

## Contract and schema validation

The browser-owned contract schemas and JSON fixtures are copied into `contract-snapshot/` from the immutable source commit above. `SNAPSHOT.json` records each source Git blob SHA; both validators verify the copied bytes against those pins.

Run:

```sh
npm install --ignore-scripts --no-audit --no-fund
npm test
python scripts/validate_contract_independent.py
```

The Node validator uses pinned Ajv Draft 2020-12 plus format validation. The independent Python validator uses pinned `jsonschema` Draft 2020-12 with `FormatChecker` and independently repeats manifest semantic checks (duplicate capability IDs, known capability versions, strict host API version ranges and entry-file inventory), including positive and negative cases. The Node validator independently covers the same semantic manifest rules alongside schema meta-validation, positive/negative fixtures, capability-to-method mapping and the diagnostics result schema.

Schema validation does not establish package trust, signature validity, ZIP safety, host runtime compatibility or permission enforcement.

## Security boundary

The host contract remains a draft. The runtime identifier `syntax-js-sandbox` is proposed and unverified. This prototype does not create a bridge, grant permissions, access browser internals or call undocumented APIs.

Cancellation is cooperative only. The actual host must enforce hard execution deadlines and terminate unresponsive runtime contexts. This package does not itself provide a sandbox.

See [SECURITY_REVIEW.md](SECURITY_REVIEW.md) for controls, residual risks and review disposition.

## Deliberately not included

- No manifest or publisher identity assigned.
- No signing key, signature, package ZIP or release asset.
- No telemetry, network, filesystem, page DOM, cookies, credentials, browsing history, shell or native code.
- No automatic repair or cross-plugin messaging.
- No direct integration with EXTENZA runtime or code.
- No merge, reset or deletion of existing repository branches.
- No physical Android validation or real SYNTAX host integration claimed.


## Host lifecycle and broker adapter

The source now includes a SYNTAX `syntax.plugin/1` session adapter and diagnostics host adapter. It accepts documented lifecycle events, checks current versioned grants before calls, validates method-specific responses and cancels outstanding work on stop, revocation, host recovery or update preparation. It invokes only `health.summary.read` and `ui.panel.present`; protocol v1 has no storage-quota method. The host transport remains injected and must be supplied by the real SYNTAX runtime/broker. See [HOST_INTEGRATION.md](HOST_INTEGRATION.md). Simulated-broker tests do not prove live browser or Android integration.

## Independent reuse example

A second sample plugin demonstrating reuse of the diagnostics runner without an Admin Diagnostics dependency is available in [examples/independent-sample-plugin](examples/independent-sample-plugin/README.md). It is a Node/CommonJS source example only; it is not an installable SYNTAX plugin or proof of a live host module loader.


## Lifecycle freshness proposal

A host-coordinated, backward-compatible v2 freshness design is documented in [LIFECYCLE_FRESHNESS_PROPOSAL.md](LIFECYCLE_FRESHNESS_PROPOSAL.md). The isolated [freshness guard](src/lifecycle-freshness.js) is a testable reference implementation only; it is not wired into the v1 session adapter and does not authenticate events. The existing `syntax.plugin/1` contract remains unchanged.


## Plugin Management System

The staged Device 2 PMS plan is documented in [PLUGIN_MANAGEMENT_ROADMAP.md](PLUGIN_MANAGEMENT_ROADMAP.md), the [PMS 0.5 dependency audit](PMS_05_DEPENDENCY_AUDIT.md) and the [PMS 0.6 preliminary readiness review](PMS_06_INTEGRATION_READINESS.md). PMS 0.1 provides a draft SYNTAX-only descriptor validator and bounded in-memory metadata catalogue; PMS 0.2 adds an immutable, read-only list/detail presentation model with filtering and no host UI dependency. Requested capabilities remain declarations, not grants. Neither stage installs or executes plugins, persists records, grants permissions or calls a host UI. PMS 0.3 adds an in-memory administrative lifecycle state model; it does not start or stop runtime code or delete plugin data. PMS 0.4 adds read-only comparison of requested capabilities against a host-provided grant snapshot, including version mismatches, missing/revoked grants and unrequested grants. It cannot grant or revoke permissions. PMS 0.5 now has a bounded source-level manifest/payload evidence preflight with canonical path, inventory, size, capability, host API range and SHA-256 checks plus deterministic error codes. It returns `preflight-incomplete`; a safe error wrapper emits stable typed error records without stack traces or raw input values. It is not a ZIP parser, signature verifier, publisher trust store, installer or staging/rollback implementation. PMS 0.6 remains blocked by those dependencies and host-baseline acceptance. No archive extraction, installation, signing or host integration is performed.
