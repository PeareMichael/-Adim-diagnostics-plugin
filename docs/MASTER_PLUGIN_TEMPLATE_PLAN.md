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


## 10. User-approved ten-stage delivery sequence and governance update (23 December 2026)

This section records the user's subsequent approval of the ten-stage incremental delivery sequence and the complete development rules. It supplements the six-phase architecture and ten-step architectural order above. Where the earlier seven-milestone packaging outline conflicts with the ten-stage sequence below, use the ten-stage sequence as the current user-approved delivery roadmap. Related work should still be batched efficiently; do not create unnecessary intermediate builds.

### 10.1 User-approved staged plugin releases

1. **v0.1 — Diagnostics Starter:** installable plugin foundation, identity/manifest validation, lifecycle checks, basic host compatibility information, simple diagnostics screen, standard results and safe error handling.
2. **v0.2 — Diagnostics Test Runner:** test registry, IDs/categories, individual and batch execution, standard statuses, bounded execution, timeout and error handling.
3. **v0.3 — Compatibility Diagnostics:** host API, capability/permission, Android runtime, JavaScriptSandbox and lifecycle compatibility checks; graceful degradation.
4. **v0.4 — Security & Package Diagnostics:** manifest/package integrity, signature and publisher trust status, capability declarations/grants, dependency and schema validation, update/downgrade safety.
5. **v0.5 — Performance & Stability Diagnostics:** bounded execution measurements, safely available resource/storage information, timeout/error tracking and stability history.
6. **v0.6 — Complete Diagnostics Dashboard:** overall health, category views, history/comparisons, privacy-safe reports, repair recommendations and safe diagnostic mode. Automatic repairs remain off unless separately approved.
7. **v0.7 — Universal Diagnostics Library:** reusable versioned check/result contract, shared test library, bounded runner, compatibility checker and plugin-specific checks.
8. **v0.8 — Specialist Module Support:** optional AI, trading, automation, developer and website/application diagnostics interfaces.
9. **v0.9 — Master Template Generator:** configure plugin identity and capabilities, select modules, generate source/tests/docs, validate and package.
10. **v1.0 — Master Plugin Foundation:** complete universal framework, shared diagnostics engine, test library, compatibility/security framework, specialist interfaces, template generator, documentation, migration/versioning rules and independent validation.

Every stage is a working milestone with an installable, versioned plugin ZIP, automated tests, relevant regression tests, package validation, release notes and clearly stated evidence. Preserve prior known-good releases. Build the smallest genuinely useful version first, reuse tested components, batch related work, automate repeatable checks and avoid duplicate implementations.

### 10.2 APK policy

Plugin ZIPs and EXTENZA APKs are separate deliverables. Use the existing EXTENZA APK for plugin-only changes. Rebuild the host APK only when inspection proves a genuine, narrowly scoped host-side change is required. Explain the reason and obtain approval for scope-changing host modifications. Do not rebuild at every plugin milestone. Preserve the existing browser, sandbox, permission broker and release workflow.

### 10.3 Complete approved development rules

**1. Small, complete releases**
- Build small, complete, independently usable plugin releases.
- Each release must work before advancing.
- Preserve previous working releases and avoid unnecessary redesign.

**2. Testing alongside development**
- Build automated tests alongside every feature and update the suite at every release.
- Run new tests and relevant regression tests.
- Validate structure, manifest, permissions, compatibility and package integrity.
- Distinguish automated, package, simulator, host-installation and physical-device evidence.
- Never claim success without evidence.

**3. Plugin release requirements**
- Produce an installable plugin ZIP at each agreed milestone, with version and change record.
- Keep plugins independently installable; Admin Diagnostics remains optional.
- Reuse shared diagnostics functionality without unnecessary dependencies.

**4. APK development**
- Prioritise plugin development over unnecessary browser APK updates.
- Rebuild EXTENZA only for a genuine host requirement and explain why.
- Preserve the working browser and release process.
- Keep plugin and APK releases separate.

**5. Security and architecture**
- Preserve the sandbox and permission broker.
- Use least-privilege, default-off permissions.
- Never bypass host security restrictions.
- Keep the shared foundation lightweight and modular.
- Use versioned interfaces and controlled compatibility changes.

**6. Autonomous development**
- Make routine technical, architectural, implementation, testing and sequencing decisions autonomously.
- Minimise interruptions and unnecessary questions; document decisions and rationale.
- Ask approval before irreversible actions, spending, credentials or sensitive access, deployment/public release, or scope-changing additions.
- Surface genuine blockers.

**7. Project records and transparency**
- Maintain authoritative records in the appropriate GitHub repository.
- Record decisions, progress, approvals, evidence, failures, fixes and next actions.
- Verify repository writes by read-back and exact branch/commit.
- Never claim a save or test without verification.

**8. Definition of done**
- Define acceptance criteria before each release.
- Call a release complete only when required features work, automated tests and package validation pass, installation/operation are verified where practical, limitations are documented and it is ready for user testing.

**9. Installation, updates and rollback**
- Test fresh installation, upgrade and removal.
- Preserve settings/data during supported updates.
- Detect incompatible upgrades before installation.
- Provide recovery/rollback routes.
- Never silently overwrite a working release.

**10. Signing and release integrity**
- Use EXTENZA's supported signing process.
- Never invent, expose or copy private signing keys.
- Verify signatures and publisher fingerprints.
- Record version and checksum.
- Clearly distinguish unsigned development packages from production-ready releases.

**11. Compatibility management**
- Record supported EXTENZA host API versions.
- Test compatibility before introducing APIs.
- Gracefully handle missing capabilities.
- Preserve backward compatibility wherever practical.

**12. Data protection**
- Collect only diagnostic information that is necessary.
- Exclude credentials, private browsing information and personal data from reports.
- Make report export user-controlled.
- Explain collection and avoid unnecessary retention.

**13. User experience**
- Maintain a consistent, professional interface.
- Show understandable results and distinguish passed, failed, warning and not-tested.
- Explain failures and recommended next steps.
- Keep specialist features optional and modular.

**14. Failure management**
- Record failures and causes.
- Fix root causes and add regression tests for significant bugs.
- Block progression when critical security or stability issues remain.
- Preserve the last known-good release.

**15. Documentation and handover**
Every release includes installation instructions, feature list, version/compatibility information, permissions/capabilities, test results, known limitations, change history, and upgrade/rollback instructions.

**16. No unfinished handovers**
- Never present a prototype, incomplete package or unverified build as finished.
- State what is complete, what was tested, what remains untested, known limitations and the user's next action.

### 10.4 Faster working method

For each milestone:
1. Inspect current source, history and host contract before coding.
2. Reuse existing working functionality and host APIs.
3. Implement one coherent feature group together with its tests.
4. Batch related changes and avoid unnecessary intermediate builds.
5. Run focused tests, then the relevant full regression suite.
6. Fix failures before declaring the milestone ready.
7. Validate and package the plugin.
8. Install and verify in EXTENZA where practical.
9. Record exact source commit, artifact checksum, test evidence and limitations.
10. Advance only when the acceptance gate is met.

### 10.5 User decision checklist — only genuine user choices

Routine engineering choices are delegated to the assistant. The user should only be asked to decide the following when the relevant gate is reached:

- [ ] **D1 — First v0.1 test handoff:** approve the proposed first installable development ZIP for personal installation/testing once automated and package checks pass.
- [ ] **D2 — Host/API changes:** approve any necessary EXTENZA APK or host API change after the exact reason, scope and security impact are explained. If no host change is needed, no decision is required.
- [ ] **D3 — Data/export policy exceptions:** approve any proposed diagnostic data collection or report content beyond the privacy-minimal defaults. Default is no extra collection.
- [ ] **D4 — Automatic repair:** decide separately if automatic repairs are ever wanted. Default remains disabled; recommendations only.
- [ ] **D5 — Specialist module scope:** approve any genuinely new specialist capability or external integration that expands scope, permissions, data access or cost. Routine implementation within already approved interfaces is autonomous.
- [ ] **D6 — Signing/release credentials:** provide or configure credentials only through the supported secure signing process if a production signing step requires user action. Never share private keys in chat.
- [ ] **D7 — Public production release/deployment:** approve publication or deployment of production releases. Test ZIP handoffs are not treated as public production releases.
- [ ] **D8 — Material scope change:** decide only when a proposal changes the approved purpose, architecture, user data access, cost or security posture.

The assistant must not ask the user to choose routine code structure, function names, UI details, test implementation, dependency reuse, bug fixes, ordinary version sequencing or documentation wording. Make those decisions autonomously within this plan.

### 10.6 Current status and immediate next action

No implementation or test completion is implied by this plan update. The next engineering action is to inspect and verify the current Admin Diagnostics repository state and EXTENZA host contract, record the baseline branch/commit and test evidence, then implement v0.1. The user is not required to make routine technical choices before this inspection.

### 10.7 User-approved project-wide decisions (23 December 2026)

The user selected the recommended option for all fourteen project-wide decisions. These are active governance defaults:

1. **Release format:** Deliver an installable plugin ZIP at every milestone.
2. **Testing responsibility:** The assistant performs automated tests and package validation; the user installs and tests each milestone release.
3. **Release frequency:** Deliver one release per completed milestone.
4. **Host updates:** Rebuild the EXTENZA host APK only when a genuine host-side change is necessary.
5. **Host compatibility:** Preserve and use the existing host APIs wherever possible.
6. **APK testing:** Validate any required updated APK before asking the user to install it.
7. **Permissions:** Least privilege; permissions and capabilities default OFF.
8. **Private data:** Exclude credentials, private browsing information and sensitive personal data from diagnostics and reports.
9. **Plugin signing:** Use the supported signing process; private signing keys remain under the user's control and must never be shared in chat.
10. **Automatic repairs:** OFF by default; recommendations only unless separately approved.
11. **Routine decisions:** The assistant autonomously makes routine technical, architectural, implementation, testing and sequencing decisions.
12. **Scope changes:** Obtain user approval before materially expanding or changing the agreed scope.
13. **Public releases:** Obtain user approval before public production publication or deployment. Private test ZIP handoffs are permitted under the agreed milestone workflow.
14. **Paid services:** Obtain user approval before spending money or creating paid commitments.

These choices operate alongside the sixteen development rules and the staged v0.1–v1.0 delivery roadmap. They do not authorize security exceptions, extra data collection, new permissions, host changes, public production deployment or paid commitments beyond the explicit boundaries above.
