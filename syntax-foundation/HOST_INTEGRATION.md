# SYNTAX host lifecycle integration boundary

**Target:** `syntax.plugin/1`, host contract `syntax.plugin-host 0.1.0-draft`  
**Status:** Contract adapter implemented; live browser integration blocked by missing host components.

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
