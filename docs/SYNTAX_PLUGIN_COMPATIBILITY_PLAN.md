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


---

## 11. Final SYNTAX plugin-track safeguards — 24 December 2026

This section aligns the plugin-track plan with the browser repository's first-two-goals plan §21. The browser repository remains authoritative; this document mirrors requirements for plugin implementation and cross-repository acceptance only.

### Plugin manager and lifecycle requirements

A SYNTAX plugin must be manageable through host-owned controls for enable/disable, update, uninstall, identity/version/API compatibility, requested versus granted capabilities, permission revocation, storage usage and clear-data. Plugins cannot replace or spoof host security, permission, update or trust UI.

The host must isolate plugin failure from browser stability. Bound execution time, message and output sizes, memory/resource use and cancellation. Validate all messages and persisted values. Revocation must affect subsequent operations; permission expansion on update requires explicit consent. Stage updates and retain a recoverable known-good state until activation succeeds where feasible.

### Diagnostics privacy and Health/Recovery API

Universal Diagnostics may consume only the versioned, documented, privacy-filtered Health and Recovery interface. It must not access page DOM, passwords, cookies, full browsing history, private-session data or arbitrary browser-private storage. No telemetry or automatic repair by default. Result states must distinguish pass, fail, warning, skipped, unavailable and permission-denied. A missing capability or unsupported check is never a pass.

Any recovery operation that changes packages, permissions, user data or browser settings remains host-owned and requires explicit user confirmation. Diagnostic plugins may recommend but cannot silently perform destructive repair.

### Package, trust and compatibility safeguards

- Browser API, manifest, package, capability catalogue, diagnostics result schema and plugin data schema are versioned independently.
- Host and plugin must consume identical shared contract fixtures and record exact commit SHAs and tested version ranges.
- Reject malformed archives, path traversal, duplicate normalized paths, symlinks where unsupported, oversized entries/archives, excessive expansion ratios, undeclared files, hash mismatches and unsafe extraction destinations.
- A checksum is integrity evidence only when its expected value comes from trusted metadata; it does not authenticate a publisher.
- Plugin backup restoration never bypasses current package, publisher, API or permission validation.
- A plugin cannot gain capabilities or publisher trust silently through an update or restore.
- Keep plugin data namespaced by immutable plugin ID and schema version; define quotas, migration, backup, clear-data, disable and uninstall behaviour.
- Dependency pins, vulnerability review, least-privilege CI and exact source-commit-to-artifact provenance are required. Validation workflows must not receive signing or release credentials.

### Cross-repository acceptance additions

- [ ] Host-owned plugin manager exposes all required lifecycle, permission and storage controls.
- [ ] Revocation, crash, timeout, malformed messages and resource exhaustion are tested.
- [ ] Diagnostics uses only the documented privacy-filtered health API.
- [ ] Backup/restore and uninstall semantics are tested without cross-plugin data leakage.
- [ ] Host and plugin run the same versioned schema/contract fixtures.
- [ ] Hostile ZIP and publisher-provenance tests reject all defined unsafe cases.
- [ ] Device/runtime and low-resource tests are recorded against exact browser/plugin commits.

No SYNTAX plugin implementation is created or approved by this addendum. EXTENZA source, identity, signing and release history remain separate and unchanged. Existing signing, key-custody, publication and destructive-action approval boundaries continue to apply.


---

## 12. Cross-review of browser-owned contract draft — 24 December 2026

The browser repository has published the draft `syntax.plugin-host 0.1.0-draft`. The authoritative files are:

- `PeareMichael/Syntax/docs/contracts/PLUGIN_HOST_CONTRACT.md`
- `PeareMichael/Syntax/docs/contracts/PLUGIN_PROTOCOL.md`
- `PeareMichael/Syntax/docs/contracts/PLUGIN_CAPABILITY_CATALOGUE.md`
- `PeareMichael/Syntax/docs/contracts/PLUGIN_PACKAGE_SPECIFICATION.md`
- `PeareMichael/Syntax/schemas/plugin-manifest.schema.json`
- `PeareMichael/Syntax/contracts/fixtures/`

This section is a compatibility review record, not adoption of the draft as an accepted runtime API. The browser repository remains authoritative; this repository must not fork or redefine its semantics.

### Draft compatibility mapping

- Manifest: schema v1; immutable plugin and publisher IDs; entry point, runtime, host API range, requested capabilities, empty v1 dependencies, file inventory and data schema version.
- Runtime/protocol: proposed `syntax-js-sandbox`, protocol `syntax.plugin/1`; no EXTENZA bridge or fallback.
- Capabilities: `ui.panel.present` v1, `storage.private` v1 and `health.summary.read` v1 only. Requested does not mean granted.
- Package: `syntax-plugin-zip/1`; exact payload inventory; detached publisher statement/signature proposal; hostile archive rejection before execution.
- Lifecycle: host-owned state transitions, bounded start/stop, revocation, staged update and rollback.
- Privacy: Diagnostics may consume only the documented coarse health summary; no arbitrary browser internals, page DOM, history, cookies or private-session data.

### Cross-review observations requiring resolution before contract acceptance

1. The manifest schema can express field shapes but cannot enforce unique IDs or paths after Unicode normalization/case folding, semantic SemVer range ordering, duplicate JSON object-key rejection, signature trust, exact ZIP contents or safe extraction. These require explicit semantic and archive validation.
2. The package signature proposal binds manifest and payload inventory digests, but trust-anchor enrolment, publisher proof-of-control, key rotation, revocation, compromise response and anti-rollback are still unresolved. Do not generate or use signing keys during this work.
3. The draft's resource ceilings are proposals. Validate them against Android device capability and adversarial archives before treating them as security limits.
4. Resolved in the browser contract snapshot: machine-readable request/response/event envelopes, method-specific result shapes, storage key/value/quota rules, display-only panels with an empty v1 actions list, and the fixed privacy-filtered health summary. The Diagnostics plugin's own diagnostic result model remains a future separately versioned schema and must not be mistaken for the host health-summary contract.
5. Runtime isolation and resource enforcement remain unproven until physical-device tests demonstrate them. The proposed runtime identifier must not be interpreted as an existing compatible host.
6. The shared fixture set is JSON test data, not yet a binary hostile ZIP corpus or executable cross-repository test harness.

### Required plugin-repository response

- [ ] Keep all EXTENZA source, manifest, identity, workflows, branches and releases unchanged.
- [ ] Pin the browser contract draft and fixture-set commit once owner accepts the version.
- [ ] Add SYNTAX-only source and tests only after the draft is accepted and repository ownership/placement is confirmed.
- [ ] Consume browser-owned schemas/fixtures; do not copy editable forks into this repository.
- [ ] Declare exact supported host API range and test it against a pinned host/fixture commit.
- [ ] Create a new SYNTAX plugin ID and publisher identity only when implementation is explicitly authorised.
- [ ] Do not sign, publish, merge branches or claim compatibility from documentation alone.

**Status:** Cross-review documented; contract acceptance and all target-device, trust, archive-parser and data gates remain open. No SYNTAX plugin code or package was created.


### 12.1 Machine-readable contract review

The browser-owned draft now also includes `contracts/host-contract.json`, `contracts/plugin-capabilities.json`, `schemas/plugin-protocol.schema.json` and `schemas/publisher-statement.schema.json`. Shared fixtures include a publisher-statement shape-only vector and an invalid unknown-protocol-method vector. These are shape/test artefacts only; the publisher fixture has no corresponding signature and establishes no trust.

The plugin-side implementation must consume the exact browser-owned descriptor, schemas and fixture set by immutable commit after owner acceptance. Do not copy the JSON files into this repository as a separately editable source of truth. Independent Draft 2020-12 validation, semantic checks and binary hostile-ZIP tests remain open.


### 12.2 Immutable browser contract and fixture pin

Cross-review target (draft only; not owner-accepted):
- Repository: `PeareMichael/Syntax`
- Branch snapshot: `main`
- Immutable snapshot commit: `4daa91791995facc8a329270ec3be495f3f05bfe`
- Contract: `syntax.plugin-host 0.1.0-draft`
- Fixture set: `syntax.plugin-contract/0.1.0-draft`
- Host descriptor blob SHA: `7bd84c02b187a9d630e8c868b68c4be8d67f4e85`
- Fixture-set index blob SHA: `840aae923e803414c646d816b297f389c0cb13a6`

The pinned snapshot includes the manifest, protocol, publisher-statement and capability-catalogue schemas; the machine-readable capability catalogue; validation plan; shared positive/negative JSON vectors; and the 42-case hostile ZIP rejection index. The binary ZIP corpus is explicitly not generated.

The plugin repository must use these exact immutable source references for review and future contract tests. A later accepted contract must receive a new explicit version and new immutable snapshot pin; do not silently follow main or infer compatibility from a moving branch. This pin is not owner acceptance, implementation approval or publisher trust.


## 13. Independent browser-contract validation checkpoint — 24 December 2026

Read-only cross-project evidence update; no EXTENZA source, manifest, release, workflow or signing material is changed by this record.

### Exact repository state inspected

- This repository `main`: `bbf7168a66530d5a1de3249b8b2da593860c0289`.
- This repository `work/v0.1-diagnostics-starter`: `b815fea967df0b0136aec14450e29601fa811365`.
- GitHub compare: branches are diverged; starter is 35 commits ahead and 7 behind main; merge base `656d36cbb29460c15a8d19273ce935760df66e58`.
- The main tree contains the EXTENZA manifest and EXTENZA runtime implementation, plus this separately labelled SYNTAX compatibility plan. The starter branch contains EXTENZA-specific source changes, Node tests, validation/release workflows and its progress/test reports.
- Neither branch was merged, reset, force-pushed or modified by this review. Preserve both histories.

### Browser-owned schema/fixture validation evidence

The SYNTAX browser repository ran its immutable draft snapshot `4daa91791995facc8a329270ec3be495f3f05bfe` through two independent Draft 2020-12 validators:

- Python `jsonschema 4.26.0`, Draft202012Validator and FormatChecker: four schemas passed meta-schema checking; six positive fixtures passed; three negative-schema fixtures were rejected as expected; three semantic-negative vectors were caught by the initial semantic checker.
- Ajv `8.17.1` with `ajv-formats 3.0.1`: four schemas passed meta-schema validation/compilation; six positive fixtures passed; three negative-schema fixtures were rejected as expected.
- GitHub Actions run: [51653419183](https://github.com/PeareMichael/Syntax/actions/runs/51653419183), successful.
- Browser-side full result and explicit limitations: `PeareMichael/Syntax/docs/contracts/VALIDATION_RESULTS_2026-12-24.md`, on validation branch `validation/draft-2020-12`.

### Compatibility interpretation

This improves confidence in the structure of the browser-owned draft only. It does **not** mean the draft contract is owner-accepted or ready for plugin implementation. The semantic checker covers only a subset of the rules; ZIP parser/corpus, publisher trust, signature verification, broker integration, runtime isolation/resource enforcement and physical-device proof remain open.

The exact browser pin remains a review target, not an accepted runtime API. This repository must continue to avoid copying browser-owned schema files into an editable fork. Do not modify the EXTENZA manifest or `plugin/main.js` to resemble SYNTAX. Do not use EXTENZA's publisher ID, runtime global, capabilities, signatures, keys or package artifacts for SYNTAX.

### Next SYNTAX-only work

1. Complete the remaining semantic validator and deterministic hostile ZIP corpus design/test tooling in the browser-owned contract track.
2. Complete target-device WebView/GeckoView and JavaScriptSandbox evidence, data semantics and publisher-trust design.
3. Obtain explicit owner acceptance of a versioned browser contract snapshot before implementation.
4. Confirm the long-term SYNTAX plugin repository placement before creating SYNTAX source or a publisher identity.
5. Once approved, implement Diagnostics and the template as a clearly separate SYNTAX track with exact host/plugin commit and fixture pins.

**Status:** Cross-review updated with independent schema-validation evidence. No SYNTAX plugin implementation, package, key, signature, release or compatibility claim is created by this addendum.


---

## 14. SYNTAX contract 0.2.0 diagnostics extension cross-review — 24 December 2026

**Browser-owned repository:** `PeareMichael/Syntax`  
**Immutable draft snapshot:** `976054894a36e74fc82be4067c90dde6d38aad82`  
**Contract:** `syntax.plugin-host 0.2.0-draft`  
**Host API:** `1.1.0`  
**Protocol:** `syntax.plugin/1`  
**Capability catalogue:** `1.1.0-draft`  
**Fixture set:** `0.2.0-draft`

### New diagnostics contract surface

The revised draft adds `diagnostics.report.present` v1, a default-deny host UI request. It does not expose diagnostic data to plugin code. The host generates and displays the overview/detailed report; Copy is a host action after a user tap and Export uses Android's document picker with user confirmation. The report is read-only and has explicit privacy exclusions.

The exact browser-owned specification is `docs/contracts/DIAGNOSTICS_REPORT_SPECIFICATION.md`. Universal Diagnostics requests only this capability. It is not allowed to read browser internals, plugin inventory, permission state or error records directly.

### Independent reference plugin and template plan

The browser-owned design selects:
- Universal Diagnostics: host-generated report launcher using `diagnostics.report.present`.
- Plugin Sandbox Self-Test: a second independently packaged plugin exercising its own private storage, coarse health summary, host-rendered panel and lifecycle.
- Master template and project generator: `templates/plugin-master/` and `tools/create-plugin/`.
- Initial source placement: separate plugin directories/packages inside `PeareMichael/Syntax`, each with its own manifest, inventory, tests, package and plugin-specific release stream. No new external repository is required for the proof.

### Validation evidence

Draft snapshot `976054894a36e74fc82be4067c90dde6d38aad82` passed:
- Python `jsonschema 4.26.0`: 47 schema/semantic/reference checks.
- Ajv `8.17.1` + `ajv-formats 3.0.1`: four schemas, eight positive fixtures and three negative-schema fixtures.
- GitHub Actions run [51655578847](https://github.com/PeareMichael/Syntax/actions/runs/51655578847).
- Full report: `PeareMichael/Syntax/docs/contracts/VALIDATION_RESULTS_2026-12-24-DRAFT-0.2.0.md`.

### Compatibility boundary

This remains a draft and is not owner-accepted. The report capability's foreground/user-initiated enforcement, privacy filtering, native UI, Copy/Export, and revocation are specified but not implemented or device-tested. ZIP parser/corpus, general RFC 8785, publisher trust, production broker, runtime isolation and Android device gates remain open.

This repository remains EXTENZA-owned. Do not modify its EXTENZA manifest, runtime, publisher identity, signing keys, package, releases or source to implement SYNTAX. The cross-review branch is documentation only; no SYNTAX plugin source/package, key, signature, release or merge is created here.


---

## 15. SYNTAX draft 0.2.0 RFC 8785 cross-language validation update — 24 December 2026

The browser-owned draft's current immutable contract/fixture snapshot is now `106ce5d99fb353eb02d017f53f7c941576d7bca3`. It supersedes the earlier 0.2.0 snapshot `976054894a36e74fc82be4067c90dde6d38aad82` for current contract review; both remain immutable historical pins.

Successful validation run: [51656039200](https://github.com/PeareMichael/Syntax/actions/runs/51656039200), runner/workflow commit `9c63ff85cefacf7cf890ce7e7378f2b8005b387b`.

- Python `jsonschema 4.26.0`, Draft202012Validator and FormatChecker.
- Ajv `8.17.1` + `ajv-formats 3.0.1`.
- Python JCS `rfc8785 0.1.4`.
- Node JCS `canonicalize 5.1.0`.
- 48 Python schema/semantic/reference checks passed; all four schemas, eight positive fixtures and three negative-schema fixtures passed in the independent Ajv run.
- Python and Node canonicalized the shared Unicode/control-character/nested-order/numeric vector to byte-identical UTF-8.

This closes the initial cross-implementation JCS vector check and selects the current digest implementation. It is not a full official RFC 8785 vector-suite certification or cryptographic signature test. Hostile ZIP corpus/parser, publisher trust, production broker, runtime isolation and Android device proof remain open.

No EXTENZA source, manifest, publisher identity, signing key, package, release, workflow or branch history is changed by this cross-review. This plugin repository remains an EXTENZA project and is not a SYNTAX implementation repository.


---

## 16. SYNTAX publisher trust, hostile ZIP generation and update-flow design — 24 December 2026

The browser-owned draft 0.2.0 work now includes:
- `docs/contracts/PUBLISHER_TRUST_AND_UPDATE_SECURITY.md`: Ed25519/JCS statement binding, explicit unknown-publisher trust, key rotation/revocation, local trust state, anti-rollback and GitHub-as-transport-only rules.
- `docs/architecture/BROWSER_AND_PLUGIN_UPDATE_FLOW.md`: stable GitHub release checks, private staging, APK identity/signer continuity, Android installer handoff, independent plugin updates and atomic recovery.
- `tools/generate_hostile_zip_corpus.py`: deterministic generator for all 42 indexed hostile ZIP vectors.

Successful GitHub Actions run [51656770770](https://github.com/PeareMichael/Syntax/actions/runs/51656770770), immutable contract snapshot `17c250fa37a966c8877d43b498a2c2bf46481456`, runner/workflow commit `3f284fe335ea72e68bf94c021f4a7d9cbca5c119`:
- 48 primary Python checks passed.
- Four schemas, eight positive fixtures and three negative-schema fixtures passed independent Ajv.
- Python `rfc8785 0.1.4` and Node `canonicalize 5.1.0` produced identical canonical bytes for the shared vector.
- All 42 binary ZIP cases were generated twice and hash-compared; the positive control passed ZIP CRC validation.

The corpus files were transient in CI and not persisted. No parser was run against the malformed archives. No real key or signature was created. Publisher trust, rotation/revocation and anti-rollback are designs only; no signing or release operation occurred.

This compatibility branch remains documentation-only. Do not copy any of these draft SYNTAX concepts into EXTENZA source without a separate migration decision. No EXTENZA source, manifest, signing identity, key, package or release was changed.


---

## 17. SYNTAX ZIP parser candidate and strict admission profile — 24 December 2026

SYNTAX's browser-owned design now selects Apache Commons Compress `1.28.0` as the leading candidate for a disposable JVM parser proof, using file-backed `ZipFile` for central-directory-first metadata. It is not yet a production dependency decision.

The strict wrapper design requires raw EOCD/local-header preflight, local/central consistency, duplicate/overlap rejection, raw path validation, no encryption/ZIP64/multi-disk/symlink/special files, bounded entry count/size/ratio and streaming SHA-256/CRC-32 before activation. The 42 deterministic ZIP vectors generated in CI are intended to test this profile. No parser has yet been run against the corpus.

Zip4j was not selected as the first candidate because multiple 2026 archive parsing/extraction issues affected versions through 2.11.6; the 2.12.0 release contains fixes. This is a design decision only, not a claim that any alternative library is vulnerability-free.

Exact SYNTAX record: `PeareMichael/Syntax/docs/contracts/ZIP_PARSER_CANDIDATE_AND_STRICT_PROFILE.md`.

This cross-review does not alter EXTENZA source, manifests, packages, publisher identity or keys. No plugin source, extraction, signing or release was performed.


---

## 18. SYNTAX Commons Compress structural ZIP probe result — 24 December 2026

The disposable JVM proof using Apache Commons Compress `1.28.0` succeeded in GitHub Actions run [51657408249](https://github.com/PeareMichael/Syntax/actions/runs/51657408249).

- Positive control passed strict structural preflight.
- All 26 indexed cases expected to reject before extraction were rejected.
- The remaining 16 cases were accepted at the ZIP-structure stage and correctly deferred to manifest/publisher/trust/API/data-migration/streaming validation.
- No payload extraction, plugin execution, signature verification or Android runtime occurred.

The proof harness is test-only under `PeareMichael/Syntax/tools/zip-parser-probe/`. It is not production parser acceptance. The 42 archives were generated in a temporary CI directory and were not uploaded or committed.

The EXTENZA repository remains unchanged in source and signing material. No EXTENZA package, publisher identity, key, release or merge action occurred.


---

## 19. SYNTAX full 42-case package-stage reference probe — 24 December 2026

Latest successful GitHub Actions run: [51658121764](https://github.com/PeareMichael/Syntax/actions/runs/51658121764), runner/workflow commit `3b2baea570181d27ac6bc199f35461ec9e744ab2`.

- Commons Compress 1.28.0 structural probe rejected all 26 cases expected before extraction.
- Python package-stage reference probe rejected all 16 deferred cases, including two bounded streaming cases for file size and compression ratio.
- Positive control passed structure and package shape only with an explicit signature-verifier test stub.
- Payloads were streamed in memory; no archive-controlled paths were extracted to disk.
- All 42 binary vectors were generated transiently in CI and were not uploaded or committed.

This is expected-phase reference coverage, not production parser/admission acceptance. No real Ed25519 verification, key lifecycle, production filesystem extraction, plugin execution, Android runtime or device test occurred. The draft remains unaccepted.

No EXTENZA source, manifest, publisher identity, key, package or release was changed.


---

## 20. SYNTAX full RFC 8785 reference-vector validation — 24 December 2026

The SYNTAX draft now imports six canonicalization input/output pairs from the `cyberphone/json-canonicalization` reference implementation at immutable upstream commit `32a48195b9b20fe67b1795e39e4509f14d860b45`, plus all 26 number serialization samples from RFC 8785 Appendix B.

Successful GitHub Actions run [51658834316](https://github.com/PeareMichael/Syntax/actions/runs/51658834316), pinned contract snapshot `6748b0c9f2f159388da0913f5f19c0be0290353b`, runner commit `d2542e10716155457e422857b5708d22e3871903`:
- Python `rfc8785 0.1.4` and Node `canonicalize 5.1.0` matched all six reference pairs.
- Both implementations matched all 26 Appendix B number vectors, including NaN/Infinity rejection.
- The complete Python suite passed 80 checks; independent Ajv schema/fixture checks passed.
- The 42 ZIP corpus still passed the 26 structural + 16 package-stage reference checks.

The upstream 100-million-number dataset (>3 GB) was intentionally not downloaded. This is strong bounded conformance coverage, not a run of that full random-number corpus. No EXTENZA source, package, publisher identity or signing material was changed.
