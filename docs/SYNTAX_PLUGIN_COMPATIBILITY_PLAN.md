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
