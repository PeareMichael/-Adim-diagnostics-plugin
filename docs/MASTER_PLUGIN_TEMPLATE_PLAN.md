# EXTENZA Admin Diagnostics & Master Plugin Foundation — Final Accelerated Plan

**Status:** Approved working roadmap / proposed implementation plan.  
**Repository:** `PeareMichael/-Adim-diagnostics-plugin`  
**Branch:** `main`  
**Purpose:** Deliver a useful, installable Admin Diagnostics plugin early, then evolve it into a reusable, secure foundation and generator for the EXTENZA plugin ecosystem.

> This document is a plan, not evidence that implementation has started or that any release is complete. Checklist items are only marked complete when implementation and the relevant evidence have been verified.

## 1. Final delivery strategy

Use **seven substantial plugin milestones** rather than ten separate development projects. Build reusable infrastructure early, develop tests alongside features, and deliver an installable plugin at each milestone.

The seven milestones are:

1. **v0.1 — Working Starter**
2. **v0.2 — Shared Diagnostics Engine**
3. **v0.3 — Compatibility & Security**
4. **v0.4 — Performance & Complete Dashboard**
5. **v0.5 — Universal Plugin Foundation**
6. **v0.6 — Specialist Modules**
7. **v1.0 — Master Template Generator and Foundation**

Each milestone must produce an updated, versioned plugin package suitable for testing. Keep prior known-good packages and their test evidence.

### Speed principles

- Inspect and reuse existing working code and EXTENZA host APIs before implementing replacements.
- Build the smallest genuinely working plugin first.
- Implement tests alongside each feature, not as a final separate phase.
- Batch related changes and avoid unnecessary intermediate builds.
- Use automated unit, contract, integration and regression tests wherever practical.
- Build shared infrastructure once and reuse it; do not create duplicate diagnostic systems.
- Develop the dashboard alongside the engine so each release remains usable.
- Defer advanced analytics, elaborate graphs, automatic repair, complex specialist functionality and excessive template customisation until they are justified.
- Do not rebuild the Android APK for plugin-only changes.
- Preserve security and meaningful release verification; speed must not be achieved by skipping essential checks.

## 2. Release-by-release implementation and test checklist

## v0.1 — Working Starter

**Goal:** Deliver the first genuinely installable and usable Admin Diagnostics plugin as quickly as possible.

### Build
- [ ] Inspect the current Admin Diagnostics source, manifest, documentation and repository history.
- [ ] Inspect the actual EXTENZA plugin lifecycle, host UI contract, capability registry, permission broker and JavaScriptSandbox boundaries.
- [ ] Record the baseline branch, commit and existing test results.
- [ ] Confirm plugin identity, ID, version, description and manifest requirements.
- [ ] Implement or complete initialisation, start, stop and uninstall behaviour using the existing host contract.
- [ ] Implement safe error handling and privacy-conscious logging.
- [ ] Create a minimal native-host-rendered diagnostics entry screen.
- [ ] Implement a small number of real, safe baseline checks (manifest/metadata validity, plugin lifecycle state and available host compatibility information).
- [ ] Define the initial standard diagnostic result shape and statuses: Healthy, Warning, Failed, Not Tested.
- [ ] Add the first automated test harness structure and release evidence format.

### Test and release gate
- [ ] Manifest and package structure tests.
- [ ] Plugin initialisation/start/stop tests.
- [ ] UI entry-point and host-contract tests.
- [ ] Baseline check and result-format tests.
- [ ] Invalid configuration and error-handling tests.
- [ ] Permission-denial and unavailable-host-feature behaviour tests where applicable.
- [ ] Package validation and signing/integrity checks supported by the existing packaging process.
- [ ] Regression tests for the existing starter behaviour.
- [ ] Install, launch, run checks and uninstall in EXTENZA where practical.
- [ ] Record exactly which checks were automated, package-only or device-verified.

**Deliverable:** Admin Diagnostics v0.1 test ZIP, source, test report and release evidence. No APK rebuild expected if the current host contract is sufficient.

## v0.2 — Shared Diagnostics Engine

**Goal:** Establish the reusable diagnostics engine early, rather than building separate systems and refactoring them later.

### Build
- [ ] Define a versioned shared diagnostic check contract.
- [ ] Define the standard result contract and stable result fields.
- [ ] Define categories, unique check IDs and severity/status semantics.
- [ ] Implement a test/check registry.
- [ ] Implement registration and discovery of checks.
- [ ] Implement individual check execution and run-all execution.
- [ ] Implement bounded execution: time limits, output limits and safe failure handling.
- [ ] Handle timeouts, thrown errors, malformed results and unavailable checks.
- [ ] Prevent one failing check from crashing the runner or browser.
- [ ] Add a simple dashboard view for running checks and viewing results.
- [ ] Make the engine separable/reusable so it can later be bundled by independent plugins.
- [ ] Add a reusable automated test harness capable of running unit, contract and regression suites.

### Test and release gate
- [ ] Registration, duplicate ID and invalid registration tests.
- [ ] Individual and batch execution tests.
- [ ] Healthy, Warning, Failed and Not Tested result tests.
- [ ] Timeout, output-limit and malformed-result tests.
- [ ] Failure-isolation tests.
- [ ] Runner and registry contract tests.
- [ ] Test harness self-tests and deterministic test reporting.
- [ ] Regression suite for v0.1.
- [ ] Package validation and EXTENZA install/runtime check where practical.

**Deliverable:** Admin Diagnostics v0.2 test ZIP, reusable diagnostics engine, automated test harness and evidence. No APK rebuild expected unless a required host interface is missing.

## v0.3 — Compatibility & Security

**Goal:** Combine related compatibility, permission, runtime and package-security checks on the shared engine.

### Build
- [ ] Check EXTENZA host API version/contract compatibility.
- [ ] Check required capability availability.
- [ ] Check plugin-declared capabilities against granted permissions without bypassing the permission broker.
- [ ] Check Android/runtime requirements and JavaScriptSandbox availability where safely exposed.
- [ ] Check lifecycle contract compatibility and failure behaviour.
- [ ] Check package manifest and required file structure.
- [ ] Check package integrity and signature/publisher trust status using host-authoritative results.
- [ ] Check declared dependencies and version constraints.
- [ ] Check data-schema and update compatibility metadata.
- [ ] Add compatibility profiles and explain missing optional features.
- [ ] Fail closed when required security/compatibility information is unavailable.
- [ ] Do not introduce broad host permissions merely to make diagnostics easier.

### Test and release gate
- [ ] Compatible and incompatible API version tests.
- [ ] Missing, unknown, undeclared, denied and revoked capability tests.
- [ ] Sandbox unavailable/restricted behaviour tests.
- [ ] Lifecycle mismatch and recovery tests.
- [ ] Valid/invalid manifest and package tests.
- [ ] Signature/trust status tests using safe fixtures.
- [ ] Missing/incompatible dependency tests.
- [ ] Optional-feature graceful-degradation tests.
- [ ] Permission broker and sandbox boundary regression tests.
- [ ] Full regression suite for v0.1–v0.2.
- [ ] Package validation and EXTENZA install/runtime checks.

**Deliverable:** Admin Diagnostics v0.3 test ZIP and security/compatibility evidence. **APK 2 is conditional:** create an updated EXTENZA host APK only if inspection proves a narrowly scoped host API is necessary and the change is approved.

## v0.4 — Performance & Complete Dashboard

**Goal:** Deliver a useful end-to-end diagnostics product with understandable results and bounded performance checks.

### Build
- [ ] Add bounded check execution-duration measurements.
- [ ] Add supported storage health/quota checks.
- [ ] Add repeated failure and stability indicators.
- [ ] Add safe diagnostic history and before/after comparisons.
- [ ] Clearly distinguish measured values from estimates or unavailable metrics.
- [ ] Build the main dashboard with overall health and category summaries.
- [ ] Add individual check details, filters and sorting.
- [ ] Add privacy-safe report generation/export.
- [ ] Add developer diagnostics mode with detailed check explanations, safe logs and troubleshooting information.
- [ ] Keep the ordinary user view simpler and less technical.
- [ ] Add repair recommendations only; automatic repair remains disabled and requires explicit approval.
- [ ] Keep UI native-host-rendered and within existing bounded panel contracts unless a separately approved host change is justified.

### Test and release gate
- [ ] Execution duration, timeout and resource-bound tests.
- [ ] Storage and quota behaviour tests where supported.
- [ ] Repeated failure and stability tests.
- [ ] History persistence and comparison tests.
- [ ] Dashboard rendering, filtering and sorting tests.
- [ ] Developer mode access and privacy tests.
- [ ] Report content, redaction and export tests.
- [ ] Repair recommendation tests confirming no automatic action occurs.
- [ ] Regression suite for v0.1–v0.3.
- [ ] Package validation and EXTENZA runtime/device checks where practical.

**Deliverable:** Admin Diagnostics v0.4 complete dashboard test ZIP and evidence. No APK rebuild unless required host capabilities are identified.

## v0.5 — Universal Plugin Foundation

**Goal:** Prove that the shared diagnostics engine and plugin development standard can be reused independently of Admin Diagnostics.

### Build
- [ ] Define the official plugin development standard and documented folder structure.
- [ ] Define versioning for host API, plugin API, diagnostics contract, template and data schemas.
- [ ] Define compatibility and migration rules.
- [ ] Separate universal plugin baseline from optional tooling and specialist modules.
- [ ] Package the shared diagnostics library so each plugin can bundle it independently until a safe shared-module loader exists.
- [ ] Provide standard identity/manifest, lifecycle, capability declaration, isolated storage, event, error and logging patterns consistent with actual EXTENZA host contracts.
- [ ] Provide reusable test fixtures, simulator interfaces and plugin scaffold.
- [ ] Create a second, independent demonstration plugin with its own feature-specific checks.
- [ ] Ensure the independent plugin has no runtime dependency on Admin Diagnostics.

### Test and release gate
- [ ] Shared library unit and contract tests.
- [ ] Diagnostics version compatibility tests.
- [ ] Independent plugin installs and runs with Admin Diagnostics absent.
- [ ] Independent plugin registers and executes its own checks.
- [ ] Plugin storage isolation and permission isolation tests.
- [ ] Lifecycle and failure isolation tests.
- [ ] Compatibility and migration tests.
- [ ] Verify no cross-plugin private data access.
- [ ] Full regression suite for v0.1–v0.4.
- [ ] Validate both plugin packages and install/runtime behaviour in EXTENZA.

**Critical acceptance criterion:** The second plugin must successfully use the bundled shared diagnostics library with Admin Diagnostics not installed. This proves the foundation is genuinely independent.

**Deliverable:** Admin Diagnostics v0.5, versioned shared diagnostics library, plugin standard/scaffold, independent test plugin and evidence.

## v0.6 — Specialist Modules

**Goal:** Add optional specialist interfaces without making the universal core heavy.

### Build
- [ ] Define optional specialist module registration and version contracts.
- [ ] Define capability declarations for specialist integrations using least privilege and default-off settings.
- [ ] Add an AI diagnostics module interface and basic example checks.
- [ ] Add a trading diagnostics module interface and basic example checks (diagnostics do not imply profitability or guarantee execution safety).
- [ ] Add an automation diagnostics module interface and basic example checks.
- [ ] Add a developer diagnostics module interface and basic example checks.
- [ ] Add a website/application diagnostics module interface and basic example checks.
- [ ] Keep modules optional, isolated and independently versioned.
- [ ] Document how future specialist modules are added without changing the universal core unnecessarily.

### Test and release gate
- [ ] Module registration and version compatibility tests.
- [ ] Missing optional module and graceful-degradation tests.
- [ ] Capability isolation and default-off tests.
- [ ] Module failure isolation tests.
- [ ] Basic example tests for each specialist interface.
- [ ] Verify ordinary plugins do not load or carry unused specialist functionality.
- [ ] Full regression suite for v0.1–v0.5.
- [ ] Package validation and EXTENZA install/runtime checks.

**Deliverable:** Admin Diagnostics v0.6 specialist-module support ZIP, example modules and evidence.

## v1.0 — Master Template Generator and Foundation

**Goal:** Generate, validate and package new plugins using the proven foundation.

### Build
- [ ] Create a new-plugin generation workflow.
- [ ] Configure plugin name, ID, description, author and version.
- [ ] Select optional specialist modules.
- [ ] Configure capability declarations with least privilege and default-off defaults.
- [ ] Generate standard folder structure, manifest and lifecycle entry points.
- [ ] Generate shared diagnostics integration and starter feature-specific tests.
- [ ] Generate documentation and build/package configuration.
- [ ] Validate generated plugin against host API, permissions, compatibility and package rules.
- [ ] Package generated plugin for EXTENZA.
- [ ] Add template versioning, upgrade guidance and controlled migration rules.
- [ ] Freeze and document the stable v1.0 baseline and future change process.

### Test and final release gate
- [ ] Generator input validation and repeatability tests.
- [ ] Generated manifest, source structure and documentation tests.
- [ ] Capability defaults and permission configuration tests.
- [ ] Generated diagnostics and test execution tests.
- [ ] Generated package integrity and signature validation.
- [ ] Generate and install a fresh independent plugin in EXTENZA.
- [ ] Run its tests without Admin Diagnostics installed.
- [ ] Validate AI and automation example plugins against the specialist interfaces.
- [ ] Permission isolation, sandbox enforcement, storage isolation and failure recovery tests.
- [ ] Update, migration and rollback safety tests.
- [ ] Full end-to-end regression suite.
- [ ] Record final source commit, package checksums, test reports and installation evidence.
- [ ] Publish the final plugin ZIP, source and developer documentation.

**Deliverable:** Admin Diagnostics v1.0, master plugin template, generator, reusable diagnostics library, independent demonstration plugins, complete source and release evidence.

## 3. Permanent automated test and simulation system

Build this incrementally, beginning in v0.1/v0.2 and expanding with each release.

### Automated test harness
- [ ] Common test discovery and registration.
- [ ] Unit, contract, integration and regression test categories.
- [ ] Deterministic results and clear failure output.
- [ ] Test reports linked to plugin version and commit.
- [ ] Re-run targeted failed tests after fixes, then run the full relevant regression suite.
- [ ] Preserve known-good test baselines and avoid claiming tests ran when they did not.

### Plugin simulator
- [ ] Simulate missing/denied/revoked permissions.
- [ ] Simulate incompatible host API versions.
- [ ] Simulate missing optional runtime features.
- [ ] Simulate startup failures and lifecycle timeouts.
- [ ] Simulate slow, unresponsive and failing checks.
- [ ] Simulate invalid manifests, packages and dependencies.
- [ ] Simulate storage limits and unavailable services.
- [ ] Keep simulator results clearly labelled as simulated; they do not replace real EXTENZA/device tests.

## 4. Release evidence standard

Every proposed plugin release must have a release record containing:

- [ ] Plugin version and exact source commit.
- [ ] Changed files and concise implementation summary.
- [ ] Automated test results and failed-test details.
- [ ] Regression test results.
- [ ] Package/manifest validation results.
- [ ] Signature/integrity status and package checksum.
- [ ] Simulator/integration results, clearly labelled.
- [ ] EXTENZA installation/runtime result, if performed.
- [ ] Physical-device verification result, if performed.
- [ ] Known limitations and deferred items.

Never treat these evidence types as interchangeable:
1. Source/unit/contract tests show code-level behaviour.
2. Package validation shows the artifact is structurally and cryptographically acceptable.
3. Simulator/integration tests show behaviour under the simulated or test-host conditions.
4. Actual EXTENZA installation/runtime tests show host integration.
5. Physical-device tests show behaviour on the tested device and Android version.

A release may be useful for testing before every evidence type is available, but its status and limitations must be stated accurately.

## 5. APK and plugin package strategy

Plugin releases and Android APK releases are separate deliverables.

| Milestone | Plugin deliverable | EXTENZA APK approach |
|---|---|---|
| v0.1 | Starter ZIP | Use current APK |
| v0.2 | Shared engine ZIP | Use current APK |
| v0.3 | Compatibility/security ZIP | New host APK only if required host interface is justified |
| v0.4 | Performance/dashboard ZIP | No rebuild unless host changes are needed |
| v0.5 | Universal foundation and independent test plugin ZIPs | Conditional host APK only |
| v0.6 | Specialist module ZIP | Conditional host APK only |
| v1.0 | Generator and final foundation ZIP | Final updated APK only if accepted host changes require it |

Do not create an APK at every plugin milestone. Any host API/capability change must be narrowly scoped, inspected, tested and kept within the user's approval boundaries. Preserve the existing EXTENZA security architecture and release workflow unless a necessary change is explicitly approved.

## 6. Permanent architectural and security rules

1. **Universal core stays lightweight.** A simple plugin must not carry AI, trading or other unused specialist frameworks.
2. **Admin Diagnostics is a consumer, not a dependency.** Other plugins must remain independently installable and usable.
3. **Shared diagnostics is bundled per plugin** until a safe shared-module loader exists.
4. **Least privilege always.** Capabilities are default-off; plugins use the host permission broker and cannot self-grant access.
5. **Sandbox boundaries are mandatory.** Diagnostics and templates cannot bypass the JavaScriptSandbox or expose arbitrary host internals.
6. **Bound all diagnostic execution.** Enforce time, output and resource limits; isolate failures.
7. **No automatic repairs without explicit approval.**
8. **Safe upgrades only.** Use versioned interfaces, compatibility checks and controlled data migrations/rollback.
9. **No broad host API additions for convenience.** Expose only narrowly scoped information genuinely needed.
10. **No false completion claims.** Mark checklist items complete only with repository read-back and appropriate evidence.

## 7. Fastest practical working method

For each release:
1. Inspect the current code and relevant host contract before changing it.
2. Reuse existing working components.
3. Implement one coherent feature group and its tests together.
4. Batch related changes; avoid unnecessary intermediate APK builds.
5. Run focused tests, then the full relevant regression suite.
6. Fix failures before declaring the milestone ready.
7. Validate and package the plugin.
8. Install and verify in EXTENZA where practical.
9. Record exact commit, artifact checksum, test evidence and limitations.
10. Move to the next milestone only when its acceptance gate is satisfied.

## 8. Explicitly deferred until justified

To protect delivery speed, do not let these delay the first useful diagnostics plugin or the universal foundation:
- Elaborate analytics and advanced graphing.
- Automatic repair execution.
- Complex specialist implementations beyond proving their interfaces.
- Excessive template customisation.
- A shared-module loader before its security and lifecycle model is proven.
- APK rebuilds for plugin-only changes.
- Unrelated EXTENZA browser redesign or release-workflow changes.

## 9. Starting point

The immediate next action is **v0.1 repository and host-contract inspection**. Establish the actual baseline and identify the smallest safe implementation slice. Do not assume the existing starter is fully working until its tests and EXTENZA integration have been verified.

This roadmap preserves the original six-phase Master Plugin Template vision—universal foundation, diagnostics, specialist modules, generator, security/quality and independent proof—while changing the delivery order to reach working, testable releases sooner.
