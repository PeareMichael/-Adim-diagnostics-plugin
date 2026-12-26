# SYNTAX Diagnostics Foundation — implementation status

**Branch:** `work/syntax-diagnostics-foundation-v0.1`  
**Status:** Expanded source-level prototype; host compatibility is not established.

## Implemented

- Reusable sequential diagnostics runner with stable check IDs and normalized pass/warn/fail/skip results.
- Maximum 128 checks, bounded check IDs/output, per-check timeout and caller cancellation.
- Per-check failure isolation, generic error output, immutable normalized results and aggregate count/status invariants.
- Injected platform probes for host bridge identity, versioned capability grants, private storage quota and privacy-filtered host health.
- Storage and health-summary probes are not invoked without the exact `storage.private@1` / `health.summary.read@1` grant.
- Display-only panel adapter requires `ui.panel.present@1`, validates host panel IDs, emits bounded plain text and always sends `actions: []`.
- Host health response timestamps are checked for valid UTC calendar dates and clock ranges, not merely a matching string pattern.
- Versioned diagnostics result schema.
- Immutable copy of four browser-owned host schemas, capability catalogue and positive/negative fixtures pinned to browser commit `4daa91791995facc8a329270ec3be495f3f05bfe`; snapshot files are verified against source Git blob hashes.
- Two independent Draft 2020-12 validation paths: Ajv 8.17.1 + ajv-formats 3.0.1 and Python jsonschema 4.23.0 with FormatChecker.
- Semantic checks for capability/method mapping, duplicate capability IDs, host API range ordering and entry-point inventory membership.
- Read-only GitHub Actions workflow and security review.

## Latest verified CI

GitHub Actions run [51851748736](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51851748736) completed successfully on commit `d2ecdeaed73b079abefbcc107779908d211e2174`.

- Node unit tests: **35 passed, 0 failed, 0 skipped**.
- Ajv Draft 2020-12 meta-schema validation: **5/5 schemas passed**.
- Positive fixtures: **6/6 passed**.
- Negative schema fixtures: **3/3 rejected as expected**.
- Semantic negative fixtures: **3/3 passed structural schema and were rejected by semantic checks**.
- Capability catalogue/protocol method mapping: passed.
- Independent Python Draft 2020-12 validation: **5/5 schemas passed**, with the same positive/negative fixture outcomes.
- Pinned browser contract snapshot Git blob hashes: verified by both validators.

This is schema, fixture and source-level test evidence only. It does not prove publisher trust, package admission, ZIP parser safety, a functioning SYNTAX host broker, runtime sandboxing or device compatibility.

## Remaining gates

- Owner acceptance and threat review of the browser-owned `syntax.plugin-host 0.1.0-draft` contract.
- Actual SYNTAX runtime API and lifecycle proof; `syntax-js-sandbox` remains proposed/unverified.
- Host-enforced hard runtime termination for non-cooperative or CPU-bound checks.
- Host broker enforcement of grants, session binding, request/response correlation, cancellation and deadlines.
- Hostile ZIP binary corpus and safe archive admission implementation.
- Publisher trust enrolment, key distribution, revocation, rotation and rollback design.
- Android runtime isolation and physical-device validation.
- Real host panel integration and cross-repository runtime fixture tests.

No manifest, plugin identity, signing key, signature, installable package, release, merge to main or EXTENZA modification is part of this work.


## SYNTAX v1 lifecycle/broker adapter

- Added `src/host-session.js` for lifecycle event handling, session-bound monotonic request IDs, method-to-capability mapping, grant checks, response correlation, method-specific result validation, deadlines and cancellation on stop/revocation/host recovery.
- Added `src/diagnostics-host-adapter.js` to connect the diagnostics runner and display-only reporter to v1 `health.summary.read` and `ui.panel.present` methods.
- Added 10 simulated broker tests covering grant denial/revocation, request correlation, lifecycle transitions, timeouts, health summary privacy and panel presentation.
- Storage quota diagnostics remain omitted: protocol v1 has no quota-estimate method.
- The SYNTAX Android source branch inspected has no plugin runtime, lifecycle manager or capability broker. This adapter is ready for a real transport but no live host integration is claimed.

CI must pass on this new commit before this stage is treated as validated. Android runtime, hard termination and broker implementation remain outstanding.

## Broker storage payload hardening

- Host-session request and response validation now enforces the protocol's 16 KiB JSON-value ceiling for private-storage values.
- Rejects non-JSON values, non-finite numbers, sparse arrays, cyclic/repeated object graphs, and non-plain object instances before broker dispatch or after broker response.
- Added regression coverage for valid JSON values, NaN/undefined request values, oversized responses and non-JSON response values.
- This is a source-level protocol guard; host-side broker quotas and independent resource limits remain mandatory.
- GitHub Actions run #80 passed on commit `55522ccca2150a08fbb84e7b7deb709fe08b5048`; 36 Node tests passed with 0 failures, and both independent Draft 2020-12 validation paths passed.

## Latest verified CI — 26 December 2026

GitHub Actions run [51970688010](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51970688010) completed successfully on commit `55522ccca2150a08fbb84e7b7deb709fe08b5048`.

- Node unit tests: **36 passed, 0 failed, 0 skipped**.
- Ajv Draft 2020-12 schema meta-validation: **5/5 passed**.
- Capability catalogue and protocol method mapping: passed.
- Positive schema fixtures: **6/6 passed**.
- Negative schema fixtures: **3/3 rejected as expected**.
- Negative semantic fixtures: **3/3 rejected at expected rules**.
- Positive semantic manifest and unknown-capability-version rejection: passed.
- Independent Python jsonschema Draft 2020-12 validation: **5/5 schemas passed**, with positive and negative fixtures passing.
- Pinned contract snapshot validation: passed.

The run validates source-level behaviour and contract fixtures only. It does not prove a live SYNTAX host broker, runtime isolation, package admission, publisher trust or Android device compatibility.

## Independent diagnostics reuse demonstration

- Added `examples/independent-sample-plugin`, a second source-level sample that imports the reusable diagnostics runner and contributes only its own `sample.*` checks.
- Added a regression test proving the sample executes through the shared result contract and does not depend on the Admin Diagnostics plugin.
- Documented the runtime boundary: this is a Node/CommonJS reuse demonstration, not an installable SYNTAX plugin. Because the host draft has no verified shared-module loader, a real plugin must bundle the approved core into its own entry point and retain its own identity and permissions.
- GitHub Actions run [51971348444](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51971348444) passed on commit `aac904c8886ca84e6c8a3711cb25947a73dceb17`; 41 Node tests passed with 0 failures, and both independent Draft 2020-12 validation paths passed (5/5 schemas, 6/6 positive fixtures, 3/3 negative schema fixtures, 3/3 negative semantic fixtures).

## Host runtime dependency discovery — 26 December 2026

- A separate SYNTAX host branch, `work/syntax-android-plugin-runtime-isolation-v0.1`, now contains a native broker, AndroidX dedicated JavaScript runtime, lifecycle manager, private storage and experimental package/trust admission components.
- Host commit `b5e06aa788075ad9adc7c68b539c2f6a2e1c54d7` passed GitHub Actions run [51971056441](https://github.com/PeareMichael/Syntax/actions/runs/51971056441): JVM unit tests and Android instrumentation-source compilation succeeded. No device execution occurred.
- The host runtime branch is not integrated into `integration/syntax-unified-baseline`. Its default runtime composition still rejects activation; production trust/consent UI, lifecycle UI wiring, CPU limits and device validation remain blockers.
- Device 2 remains a source-level package with simulated transport. It must be bundled into a single entry point before any real sandbox integration because the host does not expose a verified shared-module loader.
- No cross-repository merge or integration was performed.


## Storage JSON traversal limits — 26 December 2026

- Storage values are now bounded during traversal, before sanitized cloning: depth at most 32 and at most 4,096 visited values/properties, alongside a conservative running byte budget and final exact 16 KiB UTF-8 JSON check.
- Hostile Proxy inspection exceptions fail closed. Proxy traps may still execute in-process; only inert data parsed by a future host transport can provide a stronger trust boundary.
- Regression tests cover deep values, excessive object members, throwing request-side and response-side Proxy traps, and existing accessor/symbol/hidden-property cases.
- This is client-side validation only. Host transport parsing, independent quotas and hard execution isolation remain mandatory.


## Diagnostic result integrity — 26 December 2026

- Result normalization now accepts only plain data records with enumerable own string-keyed data properties; accessors, symbols, hidden properties, non-plain objects and hostile Proxy reflection failures fail closed.
- Optional details must be dense ordinary arrays of at most 12 own string data values. Accessor-backed or sparse detail arrays are rejected without invoking getters.
- Regression tests cover accessor-backed result fields, accessor-backed detail elements and throwing Proxy reflection traps.
- This protects the result serialization boundary; it does not isolate diagnostic check code or replace host-enforced runtime limits.


## Diagnostics cancellation and result integrity follow-up — 26 December 2026

- Diagnostic result fields are read from own data descriptors; accessors and hostile reflection fail closed without invoking getters. Detail output remains capped at 12 entries while oversized input arrays are bounded and rejected.
- The host adapter now detaches both session and caller abort listeners after each run, including failure and cancellation paths.
- Regression coverage verifies listener cleanup and hostile result/detail records.
- CI run [51971681148](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51971681148) passed the result-normalization hardening commit with **41/41 Node tests** and both independent schema-validation paths. GitHub Actions run [51971756799](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51971756799) passed on the listener-cleanup test commit: **43/43 Node tests**, 0 failures, Ajv positive fixtures 6/6, negative schema fixtures 3/3, negative semantic fixtures 3/3, and independent Python Draft 2020-12 validation 5/5 schemas with matching fixture outcomes. The later documentation-only commit is also queued for CI.


## Broker data snapshot hardening — 26 December 2026

- Lifecycle envelopes, request parameters and transport responses are copied from own data descriptors before protocol fields are read, closing Proxy get-trap spoofing of fields after shallow validation.
- Snapshot traversal is bounded by depth, node and UTF-8 serialized-byte limits; it rejects accessors, hidden/symbol keys, sparse/extended arrays, custom prototypes, cycles, repeated references and non-finite numbers.
- Broker request parameters and validated result snapshots are deeply frozen. Storage JSON values reject arrays with modified prototypes.
- Regression coverage verifies lifecycle/response Proxy get traps are not invoked and custom-prototype arrays are rejected.
- Host transport authentication, inert JSON parsing, runtime isolation and hard execution limits remain external acceptance requirements.


## Broker snapshot, cancellation race and immutable dispatch acceptance — 26 December 2026

- Lifecycle event envelopes, request parameters and transport responses are copied from own data descriptors before protocol fields are consumed. This prevents ordinary Proxy get traps from spoofing protocol and result values after the snapshot has been taken.
- Snapshot traversal is bounded to depth 32, 4,096 visited values and 32 KiB per envelope snapshot; storage values retain their separate 16 KiB JSON ceiling. Sparse/extended arrays, modified array prototypes, non-plain objects, accessors, symbols, hidden properties, cycles, repeated references and non-finite numbers fail closed.
- Request parameter snapshots and validated response results are deeply frozen before being exposed across the adapter boundary.
- Added regressions for lifecycle and response Proxy spoofing, modified array prototypes, deeply immutable dispatch parameters, and caller cancellation winning over a late transport response that ignores AbortSignal.
- GitHub Actions run [51972565409](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51972565409) passed on commit `85dfc4207294a0b9c37b4f1eb45805cf21241aa5`: **47/47 Node tests**, 0 failures; Ajv schema/fixture validation passed; independent Python Draft 2020-12 validation passed (5/5 schemas, 6/6 positive fixtures, 3/3 negative schema fixtures and 3/3 negative semantic fixtures).
- GitHub Actions run [51972708673](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51972708673) passed on the final source/test commit `d3e11efeda84b7c6b8ab4800f7e724173c73f295` with **47/47 Node tests**, 0 failures, and the same independent Ajv/Python schema and fixture results. The documentation-only follow-up is queued separately.
- This remains source-level adapter validation. Proxy reflection traps can still execute during snapshot inspection; the host must deliver authenticated, bounded JSON parsed into inert data and enforce remote cancellation and hard runtime termination.


## Atomic lifecycle admission follow-up — 26 December 2026

- Initial lifecycle grants are staged in a temporary map and committed only after every grant has passed validation, preventing partial session-state mutation from a rejected start envelope.
- Regression test confirms an invalid mixed grant list leaves the session awaiting start with no grants, then allows a subsequent valid start.
- This closes a local state consistency defect; authenticated host identity, event freshness and host-side lifecycle enforcement remain external integration requirements.


## Diagnostics probe hardening and lifecycle freshness audit — 26 December 2026

- Capability grants, health summaries and storage estimates returned by injected diagnostics probes are copied through bounded descriptor-based snapshots before their fields are consumed.
- Accessors, hostile Proxy reflection, malformed arrays, custom prototypes, cycles/repeated references, non-finite values and oversized data fail closed. Capability grants require exact `id`/`version` records and a maximum of 16 entries; health/storage probe records reject extra fields.
- Added regressions for getter-backed capability, health and storage records and unexpected probe fields.
- Lifecycle freshness remains a host-protocol blocker: v1 events contain no authenticated event/session epoch or monotonic event sequence, so replayed permission/host-state events cannot be reliably distinguished from fresh events. This is explicitly recorded rather than inventing an uncoordinated wire extension.
- Device 2 remains a source-level diagnostics and broker prototype. Host-authenticated session binding, remote cancellation, runtime termination and real Android validation remain outstanding.


- CI run [51973439275](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51973439275) passed on test commit `3fa1a74390dfc850f3360d53759eeb63b3b1e0be`: **50/50 Node tests**, 0 failures; Ajv validation and independent Python Draft 2020-12 validation passed (5/5 schemas, 6/6 positive fixtures, 3/3 negative schema fixtures and 3/3 negative semantic fixtures).

## Broker concurrency and caller cancellation follow-up — 26 December 2026

- Caller abort inputs are checked for the complete structural interface before dispatch; caller listener cleanup errors cannot mask validated responses or the original request failure.
- Added concurrent-request coverage proving capability revocation cancels only matching requests while an unrelated authorised request completes.
- Added regressions for incomplete abort signal rejection before transport dispatch and cleanup failure containment.
- Session freshness remains unresolved without a host-authenticated session epoch/event sequence in a coordinated protocol revision.
- GitHub Actions run [51973805886](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51973805886) passed on commit `d634e0bd3c0a73ce3c7cc91bc4a92d50eb8e5d84`: **53/53 Node tests**, 0 failures; Ajv and independent Python Draft 2020-12 validation passed (5/5 schemas, 6/6 positive fixtures, 3/3 negative schema fixtures and 3/3 negative semantic fixtures).


## Lifecycle freshness proposal and isolated guard — 26 December 2026

- Recovered branch baseline `2ef073fb778fb02ed59970171e5c0a253933912f`; CI run [51973873821](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51973873821) was successful on that exact head with 53/53 Node tests and independent schema/fixture validation passing.
- Added [LIFECYCLE_FRESHNESS_PROPOSAL.md](LIFECYCLE_FRESHNESS_PROPOSAL.md): preserve exact v1, negotiate a separate v2, authenticate and bind the complete event envelope to a fresh host-issued session epoch, require monotonic per-epoch sequencing and unique event IDs, bind broker request/response correlation to the epoch, and fail closed on gaps until an authenticated resynchronization under a new epoch.
- Added isolated `src/lifecycle-freshness.js`; it is not wired into v1 and does not authenticate input. It rejects wrong epochs, duplicate/stale sequence or event IDs, sequence gaps, malformed/accessor metadata and replay-window exhaustion.
- Added seven focused regression tests for ordered acceptance, duplicate sequence/ID rejection, stale epoch rejection, fail-closed gap/resynchronization, accessor and extra-field rejection, bounded replay memory, and constructor limits.
- Existing broker cancellation and concurrent capability-revocation behaviour remains unchanged. Host-side cancellation, hard termination, authenticated session binding and real Android integration remain external acceptance gates.
- No changes were made to the separate SYNTAX host repository or EXTENZA assets.

- GitHub Actions run [51974596846](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51974596846) passed on source/test commit `21aa8a35eba73d2c9c2ba6f103390a8549c0b03b`: **60/60 Node tests**, 0 failures; Ajv validation passed; independent Python Draft 2020-12 validation passed (5/5 schemas, 6/6 positive fixtures, 3/3 negative schema fixtures and 3/3 negative semantic fixtures).


## Plugin Management System — PMS 0.1 foundation

- Recovered branch head `73897054036a42736e8557f2def18594a140991e` and successful CI run #150 before changes.
- Added `PLUGIN_MANAGEMENT_ROADMAP.md` with six ordered acceptance gates (PMS 0.1–0.6).
- Implemented PMS 0.1 only under `syntax-foundation/`: versioned SYNTAX descriptor shape, strict field/ID/semver/relative-path validation, bounded capability declarations, accessor-safe input rejection and immutable in-memory catalogue records.
- The catalogue is metadata-only. Requested capabilities are declarations, not grants; no install, execution, persistence, permission decision, publisher authentication or host UI is performed.
- Added seven regression tests for normalization, immutable catalogue operations, duplicate identity, malformed/unsafe descriptors, capability declaration bounds, getter avoidance and registry capacity.
- EXTENZA root files and the separate `PeareMichael/Syntax` host repository were not modified. No signing, publishing, merging or deployment occurred.
- CI and final read-back for this change are pending.


## PMS 0.1 and 0.2 — metadata and read-only presentation

- CI run [51975411892](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51975411892) passed on commit `ac6998fe4908320d0b9a0c324f864289aec76082`; the diagnostics job, Ajv validation and independent Python Draft 2020-12 validation steps all completed successfully.
- PMS 0.2 adds a pure read-only view-model projection: stable ID-sorted list, bounded text filter, summary counts, optional selected detail and explicit requested-not-granted capability labels.
- The model is immutable and has no UI actions. It does not call host APIs, mutate registry state, render UI, enable/disable/uninstall, grant permissions or execute code.
- Added three PMS 0.2 regression tests covering stable list/detail, filtering and catalogue immutability, and invalid options/accessor rejection.
- CI run #152 found one test expectation mismatch: the filter correctly matched the shared word in both plugin descriptions. The test query was narrowed to the unique plugin ID; the implementation was unchanged.
- CI run [51975958808](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51975958808) passed on repair commit `17a8e2a4ebf498cde2ae068a434147f7a9b24dee`: **70/70 Node tests**, 0 failures; Ajv schema/fixture validation passed; independent Python Draft 2020-12 validation passed (5/5 schemas, 6/6 positive fixtures, 3/3 negative schema fixtures and 3/3 negative semantic fixtures).
- No EXTENZA assets or separate SYNTAX host repository changes.


## PMS 0.3 — administrative lifecycle state model

- Added an in-memory lifecycle state machine for catalogue records: `catalogued`, `enabled`, `disabled`, `uninstalled`.
- Repeated state requests are idempotent; enabled records must be disabled before uninstall; uninstalled is terminal.
- The model explicitly reports that runtime execution is not managed. No code is activated/stopped, plugin data is not deleted, and no host callbacks are invoked.
- Added four regression tests for transitions, idempotency, disable-before-uninstall ordering, terminal state, unknown IDs and immutable snapshots.
- GitHub Actions run [51976145772](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51976145772) passed on commit `54dc084f0765dcb38890909067678229d7ecd4ed`; Node/Ajv validation and independent Python Draft 2020-12 validation all passed.



## PMS 0.4 — permission review and grant-state model

- Added a read-only comparison of requested capability declarations against an explicit host-provided grant snapshot.
- Exact ID/version matches alone count as granted. Missing grants, version mismatches and unrequested host grants are reported separately.
- Revocation is reflected by a subsequent host snapshot omitting the grant; this module cannot grant or revoke host permissions.
- Added three regression tests for exact-version matching, least-privilege/unrequested grant reporting, revocation-by-snapshot and hostile/malformed grant input.
- GitHub Actions run [51976264994](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51976264994) passed on commit `91d25a8c938be8e063708daa069fe74c01765818`: **77/77 Node tests**, 0 failures; Ajv schema/fixture validation passed; independent Python Draft 2020-12 validation passed (5/5 schemas, 6/6 positive fixtures, 3/3 negative schema fixtures and 3/3 negative semantic fixtures).
- PMS 0.5 is blocked pending a verified SYNTAX package trust/envelope, audited bounded archive parser and host staging/rollback API. PMS 0.6 is blocked behind those dependencies and a verified host contract. No installation or signing is simulated.


## PMS 0.5 — bounded package evidence preflight (partial)

- Added `src/package-admission.js` under `syntax-foundation/` only. It validates the pinned SYNTAX draft manifest and publisher-statement shapes, semantic host API range, known capability IDs/versions, canonical `plugin/` inventory paths, duplicate/case-collision rejection, entry-point membership, exact payload inventory, per-file/aggregate expanded-size limits, and SHA-256 of caller-supplied payload buffers.
- Added stable typed failure codes and ten regression tests covering valid evidence, content tampering, inventory mismatch, path traversal, duplicate/case collisions, unknown capabilities, invalid API ranges, publisher identity mismatch, invalid UTC dates, resource limits, accessors, sparse arrays and malformed input.
- A successful result is explicitly `preflight-incomplete`, has no actions, and lists all unverified requirements. It does not parse ZIP archives, verify raw JSON duplicate keys, bind publisher-statement digests, verify Ed25519 signatures, authenticate publisher keys, extract files, stage packages, roll back, install, persist or execute plugins.
- Local preflight bounds: 200 files, 5 MiB per file, 16 MiB total expanded bytes. Host-enforced compressed-size/ratio and independent limits remain mandatory.
- This closes only source-level decoded-evidence validation. PMS 0.5 remains incomplete pending an audited archive parser, cryptographic trust provider and host-owned private staging/atomic rollback interface. PMS 0.6 remains blocked.
- CI and GitHub read-back for this change are pending.


## PMS 0.5 evidence snapshot hardening

- The initial PMS 0.5 preflight commit passed GitHub Actions run [51977050399](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977050399): **87/87 Node tests**, 0 failures; Ajv and independent Python Draft 2020-12 validation passed.
- Follow-up hardening snapshots record values from own data descriptors and reads array lengths from own descriptors; ordinary Proxy get traps are not used to retrieve validated fields. Payload bytes are copied before their size is measured.
- Added regressions for record and array Proxy get-trap avoidance, hostile reflection failures and a hostile Buffer length property. Follow-up CI pending.


## PMS 0.5 preflight and error handling — CI evidence

- GitHub Actions run [51977050399](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977050399) passed the initial preflight implementation: **87/87 Node tests**, 0 failures; Ajv and independent Python Draft 2020-12 validation passed.
- A follow-up CI run exposed one test-design issue: Node's `Buffer.from(buffer)` consults an own `length` accessor on the supplied Buffer. The implementation now uses the intrinsic typed-array length getter and `Uint8Array.prototype.set` to copy bytes without reading attacker-overridden properties.
- GitHub Actions run [51977329041](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977329041) passed that correction: **91/91 Node tests**, 0 failures; Ajv and independent Python Draft 2020-12 validation passed.
- Added `inspectPackageAdmission`: a safe caller-facing wrapper that distinguishes rejected evidence from incomplete preflight, returns stable error codes, and never exposes stack traces or untrusted input values.
- Two additional regression tests cover the wrapper's success/rejection distinction and containment of unexpected hostile inspection errors. CI for the wrapper commit is pending.
- PMS 0.5 remains partial. No ZIP parsing, raw JSON duplicate-key validation, manifest/payload digest binding, Ed25519 signature verification, publisher trust/revocation, extraction, staging, rollback, installation, persistence or execution is implemented.


## PMS 0.5 caller error wrapper and final regression evidence

- GitHub Actions run [51977398068](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977398068) passed on commit `4907654342941da59f21d0e109667827281e29d8`: **93/93 Node tests**, 0 failures; Ajv validation passed (5/5 schemas, 6/6 positive fixtures, 3/3 negative schema fixtures, 3/3 negative semantic fixtures); independent Python Draft 2020-12 validation passed with matching fixture outcomes.
- Added two safe-wrapper tests. Across the package preflight test file there are now 16 PMS 0.5 regression tests.
- The docs-only follow-up CI run [51977449145](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977449145) also passed on commit `847022f42e05aa9aef29b5b662fc4a7a1876f2fe` with **93/93 Node tests**, 0 failures, and both schema-validation paths passing.
- The failed intermediate run [51977230176](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977230176) was caused by a test using an own Buffer length getter; the subsequent typed-array intrinsic copy correction passed in run [51977329041](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977329041) with **91/91 tests**. No failure remains on the current branch.


## PMS 0.5 capability validation hardening and PMS 0.6 preliminary review

- Capability ID/version values are now type-checked before constructing the lookup key, preventing attacker-controlled object-to-string coercion and Symbol conversion failures.
- The first hardening attempt over-escaped the capability-ID pattern and was rejected by CI #164 (83/94 tests passed). The pattern was corrected using an explicit dot character class.
- GitHub Actions run [51977748788](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977748788) passed on commit `cd089672e1b50ee0dda5eb1bf31a3db2cf30573d`: **94/94 Node tests**, 0 failures; Ajv validation passed (5/5 schemas, 6/6 positive fixtures, 3/3 negative schema fixtures and 3/3 negative semantic fixtures); independent Python Draft 2020-12 validation passed.
- Added a repository-only PMS 0.5 dependency audit and a PMS 0.6 preliminary readiness review. The decision is NOT READY: the pinned host contract snapshot is unaccepted, and archive parser, publisher trust and host staging/rollback dependencies are absent from the authorised Device 2 repository.
- PMS 0.5 remains partial; PMS 0.6 is not accepted as complete. No separate host repository or EXTENZA files were changed.
