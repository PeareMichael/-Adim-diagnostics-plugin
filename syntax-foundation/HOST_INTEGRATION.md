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

## Evidence boundary

Tests use a simulated transport. They validate this adapter's protocol handling and fail-closed behaviour only. They do not prove a real host broker exists, AndroidX JavaScriptSandbox is available, plugin code is isolated, or the browser has loaded this adapter. Do not describe this plugin as installed, trusted, sandboxed or production-secure.
