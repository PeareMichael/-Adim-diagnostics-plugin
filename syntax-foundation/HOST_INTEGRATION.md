# SYNTAX host lifecycle integration boundary

**Target:** `syntax.plugin/1`, host contract `syntax.plugin-host 0.1.0-draft`  
**Status:** Contract adapter and simulated tests implemented. A separate SYNTAX Android runtime development branch now exists, but it is not integrated into the baseline branch and is not production-enabled.

## Adapter behaviour

- Accepts one `lifecycle.start` and captures host/plugin versions, opaque session context and known v1 grants.
- Handles stop, permission change, host state change and update pending events.
- Maps each request method to one documented capability and checks the current grant before dispatch.
- Uses monotonic request IDs, validates correlated response envelopes and method-specific results, and applies deadlines.
- Cancels pending requests on stop, relevant grant revocation and host offline/recovering states.
- Connects diagnostics to the privacy-filtered health summary and the display-only host panel.

## Method use

| Method | Capability | Diagnostics use |
|---|---|---|
| `health.summary.read` | `health.summary.read@1` | Read the fixed privacy-filtered health summary |
| `ui.panel.present` | `ui.panel.present@1` | Present the diagnostics report |
| `storage.get/put/delete` | `storage.private@1` | Not used |

Protocol v1 has no storage quota-estimate method. The adapter does not invent one or inspect browser/Android storage directly.

## Host-side work still required

Inspection of SYNTAX Android branch `goal0-release-current` found the browser activity and origin-based website permission store, but no plugin runtime, plugin lifecycle manager or plugin capability broker. Current `main` contains the contract documents and schemas, not an executable host runtime.

The browser must still provide an isolated runtime, authenticated session-bound transport, out-of-band plugin identity, per-operation grant enforcement, duplicate/late response rejection, lifecycle serialization, hard runtime termination and Android device validation.

## Dependency audit — Device 2 continuation

**Inspected host source:** `PeareMichael/Syntax`, branch `goal0-release-current`, commit `6f553b846e3c58d745350cc3b5b932d7b792d4a6` (tree returned 111 entries; not truncated). This is a read-only inspection; no host-repository files were changed.

The inspected tree contains the browser activity, origin-scoped website permission store, browser tests and the draft plugin contract/schemas. It does not contain implementation paths for a plugin runtime, plugin manager, plugin session broker, plugin package installer, or plugin lifecycle controller. The Android app dependency file also does not declare AndroidX JavaScriptSandbox. The browser's existing website permission decisions are not plugin capability grants and must not be reused as such.

### Required host dependencies, in implementation order

1. **Runtime feasibility spike:** verify AndroidX JavaScriptSandbox availability, supported Android versions, process isolation, memory/CPU controls, and deterministic termination on the actual supported device matrix. The current app declares `minSdk 26`; runtime support must be established against that floor rather than assumed.
2. **Package admission and identity:** bounded ZIP parser/extractor, canonical path and duplicate-entry defenses, manifest/file-digest validation, publisher trust/signature verification, immutable plugin identity, and private staging. No package may execute during download or validation.
3. **Host-owned lifecycle manager:** installation state machine, serialized start/stop/update/recovery transitions, one active runtime session until concurrency is device-proven, and forced termination after stop deadlines.
4. **Authenticated session binding:** bind plugin ID, publisher identity, runtime instance and opaque session context out-of-band. The opaque context in this prototype is correlation data only, not authentication.
5. **Capability broker:** closed method allowlist, current per-plugin grants checked on every operation, grant revocation effective before event delivery, method-specific result validation, duplicate/late/unsolicited response rejection, bounded framing, duplicate JSON-key rejection and lifecycle serialization.
6. **Host-owned UI and storage:** render bounded declarative panels; retain empty panel actions in v1. Implement plugin-ID-namespaced storage, data-schema validation, 16 KiB value / 256 KiB plugin / 512-key quotas, depth/member limits and atomic writes as specified by the host contract.
7. **Resource and failure controls:** hard execution deadline with runtime termination, memory/CPU and message/output limits where enforceable, crash isolation, recovery and cleanup. Cooperative AbortSignal cancellation in this package is not a substitute.
8. **Acceptance evidence:** hostile ZIP corpus and parser fuzzing, broker protocol/security tests, lifecycle race tests, publisher trust rotation/revocation tests, device runtime/termination/resource tests, and cross-repository contract compatibility against exact commits.

### Current division of responsibility

This Device 2 package supplies a reusable diagnostics runner, strict client-side validation, a SYNTAX draft session adapter and simulated-transport tests. It does not implement the host dependencies above. The next host-integration milestone is therefore blocked on host-side runtime, package admission, lifecycle and broker work; adding more client-side simulation cannot close those gates. Keep Device 2 isolated under `syntax-foundation/`; host implementation work belongs in the separate `PeareMichael/Syntax` repository and requires its own approved workstream.

## Evidence boundary

Tests use a simulated transport. They validate this adapter's protocol handling and fail-closed behaviour only. They do not prove a real host broker exists, AndroidX JavaScriptSandbox is available, plugin code is isolated, or the browser has loaded this adapter. Do not describe this plugin as installed, trusted, sandboxed or production-secure.

## Updated host dependency audit — 26 December 2026

The earlier audit below correctly described the inspected baseline at that time. A newer host implementation has since appeared on a separate SYNTAX development branch.

**Host source branch:** `PeareMichael/Syntax`, `work/syntax-android-plugin-runtime-isolation-v0.1`  
**Inspected host commit:** `b5e06aa788075ad9adc7c68b539c2f6a2e1c54d7`  
**Host CI:** [run 51971056441](https://github.com/PeareMichael/Syntax/actions/runs/51971056441) — successful. The JVM unit-test task and Android instrumentation-source compilation passed. No emulator or physical-device test, APK assembly, signing or release was performed.

### Runtime components now present on that branch

- Native `PluginHostBroker` implementing `syntax.plugin/1`, with session handles, per-operation permission checks, method allowlisting, message limits and duplicate request-ID rejection.
- `PluginRuntimeManager` and `PluginRuntimeLifecycleController` for one-at-a-time execution, lifecycle start/stop, revocation and shutdown handling.
- AndroidX JavaScriptSandbox dedicated-process runtime with feature-gated termination, heap/evaluation bounds and no WebView fallback.
- Private plugin storage with per-item and aggregate quotas.
- Strict JSON parser, ZIP admission verifier, publisher trust store, durable verified-package records and runtime admission revalidation interfaces.

The runtime's lifecycle-start event carries the same `syntax.plugin/1` envelope and `hostApiVersion`, `pluginVersion`, `grantedCapabilities`, and `sessionContext` fields expected by this Device 2 adapter. The native broker exposes the two methods used by diagnostics, `health.summary.read` and `ui.panel.present`, with the corresponding capability checks. This is preliminary source-level contract alignment, not an end-to-end integration test.

### Remaining blockers — do not overstate readiness

- The runtime branch is separate from `integration/syntax-unified-baseline`; the baseline tree inspected still does not contain the runtime implementation. No merge or cherry-pick has been performed.
- `PluginRuntimeHost` defaults to an admission verifier that rejects every activation. Although ZIP admission, publisher-trust and verified-package components exist, a production trust-provisioning UI, explicit foreground consent UI and approved production composition are still absent.
- The lifecycle composition root is not yet wired into the actual MainActivity / PluginManagementActivity flows. Host panel and health providers remain injected interfaces.
- CPU-time quotas, hostile-script/resource-exhaustion validation and actual device execution remain outstanding.
- Device 2's current source modules use CommonJS. The Android sandbox executes a single admitted entry point and does not provide a verified shared-module loader; a real diagnostics plugin must bundle its core and adapter into one self-contained entry point.
- The host branch CI previously failed because `LocalPublisherTrustStore` referenced an unimported `Base64` symbol. This was corrected to use `java.util.Base64.getDecoder()`; the later host CI run above passed.

### Next integration sequence

1. Keep this Device 2 source package independent and contract-tested.
2. Wait for the host runtime branch to be accepted into the intended SYNTAX integration baseline through its own governed workstream.
3. Bundle the diagnostics core, host-session adapter and plugin-specific checks into a single entry point; verify it against the exact host contract and broker.
4. Add a host-side contract fixture that exercises diagnostics requests against the native broker, then add Android instrumentation/device evidence.
5. Do not call the plugin installable, trusted, sandboxed or production-ready until package trust, explicit consent, lifecycle wiring and device gates are closed.
