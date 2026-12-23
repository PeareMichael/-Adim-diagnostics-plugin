# EXTENZA Development Rules

**Status:** Approved by the project owner on 2026-12-23  
**Applies to:** Admin Diagnostics, the shared diagnostics foundation, and the Master Plugin Template  
**Relationship to roadmap:** These are permanent working rules. They govern how the approved roadmap is implemented; they do not replace or silently alter the Master Plugin Template plan or its milestone schedule.

## 1. Incremental development
1. Build in small, complete, independently usable plugin releases.
2. Each milestone must be usable and appropriately verified before advancing.
3. Preserve previous known-good releases and retain their source and test evidence.
4. Avoid unnecessary redesigns, duplicated systems, and changes to already-working functionality.

## 2. Testing and evidence
1. Develop automated tests alongside each feature.
2. Update the plugin test suite with every release.
3. Run relevant new tests and regression tests at each milestone.
4. Validate plugin structure, manifest, permissions, compatibility, and package integrity.
5. Distinguish automated test results from package validation, host integration, installation, and physical-device testing.
6. Never claim that a feature or release works without supporting evidence.

## 3. Plugin releases
1. Produce an installable plugin ZIP at each agreed milestone.
2. Give each release a clear version number and change record.
3. Keep plugins independently installable.
4. Admin Diagnostics is optional; other plugins must not depend on it.
5. Reuse the shared diagnostics foundation without introducing unnecessary dependencies.

## 4. EXTENZA APK releases
1. Prioritise plugin development over unnecessary browser APK updates.
2. Rebuild EXTENZA only when a genuine host-side change is required.
3. Explain why a host change is necessary before implementing it.
4. Preserve the existing working browser and its release process.
5. Keep plugin releases separate from browser APK releases.

## 5. Security and architecture
1. Preserve EXTENZA's JavaScriptSandbox and native permission-broker boundaries.
2. Use least-privilege permissions, disabled by default.
3. Never bypass host security restrictions to make a diagnostic pass.
4. Keep the shared foundation lightweight and modular.
5. Use versioned interfaces and controlled compatibility changes.

## 6. Autonomous development and approval boundaries
1. The assistant may make routine technical, architectural, implementation, sequencing, and testing decisions autonomously.
2. Minimise interruptions and unnecessary questions.
3. Document significant decisions and their reasoning.
4. Obtain explicit approval before irreversible actions, spending or paid commitments, credentials or sensitive access, deployment or public release, or scope-changing additions.
5. Surface genuine blockers and decisions that require the project owner's input.

## 7. Project records and transparency
1. Maintain authoritative development plans and progress records in the appropriate GitHub repository.
2. Record completed work, test evidence, failures, fixes, approvals, blockers, and next actions.
3. Verify repository changes by reading them back and checking the exact branch and commit.
4. Never claim that a repository change was saved without verifying it.

## 8. Release discipline
For each milestone, use the following working sequence:
1. Inspect the current source and relevant EXTENZA host contract.
2. Reuse existing working components.
3. Implement a coherent feature group and its tests together.
4. Run focused tests, then the relevant regression suite.
5. Fix failures before declaring the milestone ready.
6. Validate and package the plugin.
7. Test installation and runtime in EXTENZA where practical.
8. Record the exact source commit, artifact checksum, test evidence, and known limitations.
9. Advance only when the milestone's acceptance criteria are met.

**Non-negotiable:** A test ZIP may be delivered with clearly stated limitations, but automated test success must never be presented as proof of actual device installation or runtime success.
