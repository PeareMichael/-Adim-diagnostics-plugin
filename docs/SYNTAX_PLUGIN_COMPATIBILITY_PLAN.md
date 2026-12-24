# SYNTAX Plugin Track — Repository Compatibility and Migration Plan

**Status:** Planning only; no SYNTAX implementation is approved or claimed by this document.  
**Repository:** `PeareMichael/-Adim-diagnostics-plugin`  
**Current project identity:** Existing EXTENZA Admin Diagnostics project.  
**Related browser repository:** https://github.com/PeareMichael/Syntax  
**Authoritative host contract:** SYNTAX repository, once its versioned API specification is accepted.

## 1. Purpose and repository protection

This document establishes a separate, explicitly labelled SYNTAX planning track without changing or replacing the existing EXTENZA Admin Diagnostics project.

The current repository contains EXTENZA-specific material, including:
- EXTENZA plugin ID and publisher identity in `manifest.json`.
- The injected `extenza` runtime API and EXTENZA lifecycle in `plugin/main.js`.
- EXTENZA capability names, host UI assumptions and compatibility declarations.
- EXTENZA-specific development rules and master-template roadmap.

These must remain intact for the existing project. The current files are not a SYNTAX installable package and must not be advertised as one.

## 2. Repository roles

- The SYNTAX browser repository owns the native browser, host API, permission broker, plugin runtime, package-validation rules and host compatibility policy.
- This repository may own the SYNTAX Universal Diagnostics implementation and later the SYNTAX plugin template, but only after the owner confirms this repository's role and the source audit is complete.
- The browser repository's versioned contract is authoritative for host behaviour.
- This repository must declare exact supported SYNTAX host API versions and run shared contract tests.

## 3. No blind porting

Before any SYNTAX implementation:
- [ ] Record the exact current branch and HEAD commit.
- [ ] Inventory all files, tests, workflows, release assets and repository history.
- [ ] Classify each file and behaviour as EXTENZA-specific, reusable concept, or unknown.
- [ ] Identify all EXTENZA package IDs, publisher IDs, runtime globals, capability identifiers, lifecycle assumptions and build/package assumptions.
- [ ] Preserve the EXTENZA track and its approved records.
- [ ] Design a distinct SYNTAX plugin ID and publisher identity; never reuse EXTENZA identity or signing material.
- [ ] Map each intended SYNTAX feature to an explicit host API method and capability.
- [ ] Reject any proposed feature that requires undocumented host internals.
- [ ] Keep SYNTAX source, package metadata, tests and release history clearly separated from EXTENZA artifacts.

Reusable ideas may include a bounded diagnostics check registry, normalized result model, failure isolation, test fixtures, documentation patterns and template-generation concepts. Each must be reviewed and reimplemented against the SYNTAX contract rather than assuming compatibility.

## 4. Required SYNTAX contract before coding

The SYNTAX host contract must define and version:
- Manifest schema and immutable plugin identity.
- Package structure, file inventory, size limits and integrity metadata.
- Publisher identity and trust verification.
- Runtime and entry-point contract.
- Host API compatibility range.
- Capability declarations and user-granted permissions.
- Lifecycle events, state transitions and cleanup.
- Structured request/response and error semantics.
- Plugin-owned namespaced storage and schema migration.
- Browser-owned UI contribution model.
- Resource/time/output limits and failure isolation.
- Update, rollback, disable and uninstall behaviour.
- Logging and privacy-safe diagnostic results.

The plugin implementation must validate all host responses and treat messages and package content as untrusted input. It must not attempt to self-grant permissions, access browser internals, read credentials/cookies/full history/page DOM, or bypass the host permission broker.

## 5. Universal Diagnostics implementation plan

Once the host contract and runtime are accepted:
1. Create a distinct SYNTAX plugin identity and manifest.
2. Implement a minimal lifecycle entry point using only the SYNTAX API.
3. Add the common check/result contract with stable plugin-scoped IDs.
4. Add bounded check execution, timeout handling and per-check failure isolation.
5. Add only real checks supported by granted capabilities.
6. Treat denied permissions and unavailable optional APIs as explicit unavailable/skipped/warning results, never false passes.
7. Add the host-consistent purple UI through approved UI contributions.
8. Add privacy-safe logs and reports; no telemetry by default.
9. Add package, API, lifecycle, permission, storage, update and recovery tests.
10. Install and verify against an actual SYNTAX browser build.

Diagnostics must not be a placeholder dashboard and must not claim to test host functionality that the host does not expose.

## 6. Shared diagnostics core and master template

The shared diagnostics engine is a reusable library/pattern, not a privileged service and not a dependency on the Diagnostics plugin being installed.

- Bundle or otherwise distribute the shared core according to the host contract; do not assume a shared runtime module loader exists.
- Keep the core small and independent from optional specialist features.
- Version the diagnostics check/result schema separately from the host API.
- Keep plugin-specific checks in each plugin.
- Generate unique plugin identity, publisher metadata and storage namespace for every new plugin.
- Never copy keys, tokens, signatures or publisher identities from the template.
- Include unit, host-contract, package, permission, lifecycle, storage and migration tests in generated projects.
- Document how template updates are adopted without silently overwriting plugin-specific code.

The template is not proven until a second independent plugin is generated, installed and verified with Diagnostics absent, and both plugins coexist without namespace, permission or lifecycle conflicts.

## 7. Cross-repository compatibility gates

- [ ] SYNTAX host contract is versioned and accepted.
- [ ] This repository declares the exact supported contract version/range.
- [ ] Both repositories include tests for the same API schema and fixtures.
- [ ] A minimal plugin installs and communicates with the corresponding browser build.
- [ ] Permission grant, denial and revocation are verified.
- [ ] Package tampering, malformed archives and incompatible versions are rejected.
- [ ] Lifecycle, storage isolation, disable and uninstall are verified.
- [ ] Plugin update, migration and rollback are verified.
- [ ] Diagnostics passes real host integration tests.
- [ ] A second independent template-generated plugin passes the same tests.
- [ ] Evidence records both repository commit SHAs and exact host/plugin versions.

No compatibility claim is complete based only on documentation, a unit test, or a successful build of one repository.

## 8. Security, release and approval rules

- Least privilege; capabilities are not requested unless a real feature requires them.
- User consent is required for first install and permission expansion.
- No arbitrary native Android code downloaded and executed as the default plugin model.
- Do not call the runtime a sandbox unless its boundaries are enforced and tested.
- Do not include credentials, private browsing data or secrets in diagnostic output.
- No automatic repair or telemetry by default.
- Plugin packages and browser APKs have separate release and trust mechanisms.
- Do not reuse EXTENZA signing keys, package identities or publisher identities.
- Preserve the owner's explicit approval boundary for sensitive access, signing arrangements, every signing operation, paid commitments, destructive actions and public releases.
- Keep test, package-validation, simulated-host, real-browser and physical-device evidence distinct.

## 9. Current status

- Existing EXTENZA Admin Diagnostics files remain the active contents of this repository.
- This document creates only a SYNTAX planning track.
- No SYNTAX plugin implementation, compatible package, installable ZIP, master template, signing key or release is created or verified by this document.
- The next action is to complete the browser-side SYNTAX host contract and cross-review it here before implementation.


---

## 10. SYNTAX branch and release audit addendum — 24 December 2026

This addendum records the inspected GitHub state. It does not change the EXTENZA implementation or declare any existing file SYNTAX-compatible.

### Repository baseline and branch divergence

- `main` HEAD: `912cae4bca2606c4cecb1f22cd50479dbed61658`.
- `work/v0.1-diagnostics-starter` HEAD: `a9da4d9f6be6606c5fe82a4195b60702e340f579`.
- The branches are diverged: starter is 31 commits ahead and one behind main; merge base `656d36cbb29460c15a8d19273ce935760df66e58`.
- Main contains the earlier EXTENZA manifest/source/docs. The starter branch adds Node-based tests, a source-manifest validator, validation and release workflows, a progress record and a test report, and changes the plugin manifest and entry point.
- Both inspected branches have branch protection disabled.
- Preserve both branches and histories. No merge, reset or force-push is authorised by this compatibility review.

### What the starter evidence proves

- Validation workflow run [51480341164](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51480341164) succeeded on source commit `b2dcf456322842831b166b6901171f2bfcd3ca3e`; the test report records 15 passing tests and successful source-manifest validation.
- Release workflow run [51502255745](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51502255745) succeeded on starter HEAD `a9da4d9f6be6606c5fe82a4195b60702e340f579`.
- The resulting GitHub release `v0.1.0` contains `Admin-Diagnostics-plugin.zip` (3,394 bytes; SHA-256 `b6710c1937bc6c6623c68ad445aad07081811a1bbeadc166a4ed3a51c3443f9c`).
- The release tag points to merge-base commit `656d36cbb29460c15a8d19273ce935760df66e58`, not the starter commit used to build the ZIP. The release workflow omits an explicit tag target. Therefore the asset's build source and the release tag's source are not aligned; provenance is not reproducible from the tag.
- The archive is an EXTENZA package artifact, not a SYNTAX package. Its manifest claims EXTENZA publisher identity and runtime; no cryptographic publisher signature or physical-device installation/runtime evidence was established by the inspected records.
- Existing starter README/progress statements saying no public release ZIP exists are stale as of this audit. The asset's existence does not prove signing, publisher authentication, installation or runtime success.
- The source validator's filesystem tests and ZIP integrity check do not replace a hostile-archive parser test suite in SYNTAX.

### Reuse classification

**Potentially reusable concepts after reimplementation against the SYNTAX contract:** normalized diagnostic results; bounded check registry; per-check exception isolation; deterministic Node test patterns; manifest metadata validation; canonical file inventory and SHA-256 checks; rejection tests for path traversal and symlinks; least-privilege capability declarations; privacy-conscious report wording; CI with read-only validation permissions.

**EXTENZA-only; do not port as-is:** plugin ID `com.extenza.admin-diagnostics`; publisher claim `com.extenza.samples`; runtime `extenza-js`; global `extenza` and `extenzaPlugin`; EXTENZA capability names and semantics; EXTENZA lifecycle dispatch; EXTENZA package/signing/trust assumptions; all code coupled to its host UI or permission broker.

**Unknown until separately reviewed:** whether any implementation detail can be safely generalized beyond the concepts listed above. No existing source file is approved for direct SYNTAX reuse.

### SYNTAX migration rule

The browser repository must first publish the authoritative, versioned SYNTAX manifest/package/API/capability/lifecycle/storage/UI/error contract and shared fixtures. Only then may this repository add a separate SYNTAX implementation with a new plugin ID and publisher identity, while preserving EXTENZA source, releases, tests and history. Both tracks must remain independently buildable and independently versioned.
