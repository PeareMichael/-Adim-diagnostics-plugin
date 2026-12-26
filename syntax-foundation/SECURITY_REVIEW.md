# SYNTAX Diagnostics Foundation — security review

**Review date:** 25 December 2026  
**Scope:** Source-level diagnostics runner, injected platform probes and display-only panel adapter.  
**Contract reference:** Browser repository commit `4daa91791995facc8a329270ec3be495f3f05bfe`, `syntax.plugin-host 0.1.0-draft`.  
**Disposition:** Prototype review; not a production security approval.

## Controls added

- Diagnostics checks are explicitly registered by trusted package code; the runner does not discover or execute arbitrary third-party code.
- Maximum 128 checks per run; check identifiers are bounded to 96 characters; check timeouts are constrained to 1–30,000 ms.
- Checks run sequentially. One failed check does not prevent later checks from being recorded.
- Each check receives an AbortSignal. Callers can cancel a run; the active check receives cancellation and remaining checks become `skip`.
- Result status values are closed to `pass`, `warn`, `fail`, `skip`. Summaries/details are bounded, control characters are removed and thrown exception text/stack traces are not copied into results.
- Result objects and their details arrays are frozen. Aggregate counts and overall status are derived from normalized results.
- Platform checks use injected probe functions only. They do not call Android, browser or host APIs directly. Storage and health-summary probes are not invoked unless their exact v1 capability grants are present.
- Storage diagnostics require `storage.private@1` and emit only a coarse threshold outcome; usage/quota byte values are not included in reports.
- Host health diagnostics require `health.summary.read@1` and accept only the five documented subsystem IDs and four coarse status values; timestamps and other host fields are not copied into results.
- Panel display requires the exact `ui.panel.present@1` grant. The adapter sends only `ui.panel.present`, bounded plain text, an allowed severity and `actions: []`.
- Host response panel IDs are bounded and pattern-checked. Permission failures and host exceptions are reduced to generic non-sensitive outcomes.
- CI receives read-only repository permissions and no publisher/signing credentials.

## Issues corrected during this review

- Panel report line breaks are now real line separators rather than literal backslash-n text.
- Panel reports reject inconsistent result counts or overall status.
- Panel IDs returned by the host are checked against the draft protocol shape.
- Check count, identifier length, cancellation and result immutability have explicit tests.
- Browser contract schemas and fixtures are pinned to an immutable browser commit and checked against Git blob SHA-1 values before validation.

## Residual risks and limits

1. **Cancellation is cooperative.** `Promise.race` and AbortSignal cannot terminate synchronous CPU-bound JavaScript or a check that ignores its signal. A real host must enforce a hard runtime deadline and terminate the isolated execution context. This prototype does not provide a sandbox.
2. **Probe trust is external.** Injected probes must be implemented by a future host adapter with narrow, documented broker methods. A malicious or buggy probe can still consume resources or return misleading values.
3. **Host contract is draft-only.** The browser contract marks `syntax-js-sandbox` proposed/unverified. No bridge, lifecycle, broker, permission store or runtime availability is proven here.
4. **JSON Schema is not semantic or security validation.** Duplicate JSON keys, UTF-8 byte ceilings, request/session correlation, capability grants/revocation, ZIP parsing, publisher trust, signatures and Android isolation require separate enforcement.
5. **Schema invariants are partly semantic.** The result schema describes field shapes; code enforces result/count/overall-status consistency. Host protocol schema validation cannot prove a response matches its originating method/session without broker state.
6. **No hostile archive or binary corpus execution is included.** The pinned fixture set contains schema and semantic JSON fixtures only. The browser's hostile ZIP corpus is documented as not generated.
7. **No physical-device or real-host integration tests have been run.**

## Explicitly out of scope

No telemetry, network access, filesystem access, browsing history, cookies, page DOM, credentials, automatic repair, shell, native code loading, cross-plugin messaging, package installation, signing, release, publication or merge to `main`.

## Review conclusion

The source-level prototype has bounded inputs/outputs and clear permission boundaries for its narrow panel adapter. It is suitable for continued isolated development and test work only. It must not be described as sandboxed, installable, trusted, host-compatible or production-secure until the residual gates above are independently proven.


## JSON value boundary hardening

The private-storage value validator now inspects own property descriptors without reading accessor properties. It rejects getters/setters, symbol keys, non-enumerable properties, sparse arrays, arrays with extra properties, non-plain objects, non-finite numbers, cycles and repeated object references. It serializes a sanitized copy with null-prototype object containers for the UTF-8 byte ceiling, avoiding execution of payload getters or object-level `toJSON` hooks during validation. The same validation applies to storage.put input and storage.get response values.

Regression tests verify that rejected getters are never invoked and that symbol, hidden-property and extended-array payloads fail closed. This remains client-side defense in depth; the host must independently parse bounded JSON and enforce its own byte, depth, member and quota limits.

## Broker record and array boundary hardening

Lifecycle envelopes, capability grant records, host responses and health subsystem records are now required to be plain data records with enumerable own string-keyed data properties. Accessor-backed records, symbol keys, hidden properties, class instances and other non-plain prototypes are rejected before their values are read. Capability and health subsystem arrays must be dense ordinary arrays with own data descriptors at each index; sparse arrays and accessor-backed elements fail closed.

Regression tests prove that getters attached to lifecycle envelope fields, nested start parameters, capability array elements, host result records and subsystem array elements are rejected without executing those getters. These checks protect the JavaScript adapter boundary; the host transport must still deliver authenticated, bounded, parsed protocol messages and enforce its own schema and lifecycle rules.

## Lifecycle/broker adapter review

- Lifecycle messages require the exact `syntax.plugin/1` envelope and event-specific fields; repeated start, unknown events, unsupported capabilities and invalid versions fail closed.
- Session context is an opaque correlation value, never a bearer token or permission credential.
- Each method maps to one fixed capability; current grants are checked before dispatch and correlated responses are validated against the requested method.
- Revocation aborts matching pending requests. Stop/update events abort the session. Offline/recovering host states reject new requests and cancel pending work.
- The injected transport must be bound to one authenticated host session; this adapter does not authenticate host or plugin identity itself.
- Health summaries are restricted to the v1 coarse allowlist; panel requests are text-only with `actions: []`.
- Host health `checkedAt` values are validated for actual UTC calendar dates and time ranges; malformed month/day/hour/minute/second values fail closed.
- No storage quota method is invented; protocol v1 does not define one.

The SYNTAX Android branch inspected contains browser UI and website permission storage but no plugin runtime, lifecycle manager or capability broker. Tests use a simulated transport only. The browser must implement host-owned transport, out-of-band session identity binding, per-operation grant enforcement, hard runtime termination and device tests before this can be called live integration or production-secure.

## Bounded traversal and hostile object handling

The 16 KiB storage JSON-value check now also bounds validation work before cloning: maximum depth 32 and maximum 4,096 visited values/properties, with a conservative running byte budget before the final exact UTF-8 serialization check. Descriptor/prototype/key inspection is guarded so hostile Proxy traps fail closed rather than escaping validation. The same limits apply to storage input and successful storage response values.

Regression coverage includes over-depth values, over-member values, throwing Proxy traps and response-side Proxy traps. These are defensive limits on values crossing the adapter API; they do not replace host-side parser limits or a hard execution boundary. JavaScript Proxy traps can execute during inspection, so callers must still treat in-process plugin objects as untrusted and the host must independently parse transport JSON into inert data.

## Broker storage value boundary

Private-storage `storage.put` values and successful `storage.get` response values are checked as JSON-compatible data and limited to 16 KiB of UTF-8 serialized JSON. Invalid values, non-finite numbers, sparse arrays, cycles/shared object references and non-plain objects fail closed. This client-side validation supplements, but does not replace, host-enforced storage quotas, schema validation and transport message-size limits. Regression tests cover both request and response paths.


## Diagnostic result object boundary hardening

Diagnostic check outputs are now inspected through own property descriptors before normalization. Accessor-backed fields, symbol keys, hidden properties, non-plain objects, sparse/extended detail arrays and hostile Proxy reflection failures are rejected as generic failed checks without reading accessor values. Detail arrays are bounded to the documented maximum and each accepted element must be a string. This prevents result normalization from invoking plugin-controlled getters or accepting non-data result containers. The runner still executes trusted registered check functions in-process; this is not a sandbox or a hard CPU/resource boundary.


## Diagnostics cancellation listener lifecycle

The host adapter now removes the session and caller abort listeners in a finally block after each diagnostics run. This prevents completed runs from retaining listener closures on long-lived session or caller signals. Cancellation remains cooperative: a check that ignores its AbortSignal can continue executing until the host enforces an external runtime deadline.


## Descriptor-derived broker snapshots

Lifecycle envelopes, broker requests and broker responses are now copied into bounded plain-data snapshots using own property descriptors before protocol fields are consumed. This prevents Proxy get traps from spoofing protocol, request or result fields after a superficial descriptor check. Snapshotting rejects accessors, hidden/symbol keys, sparse or extended arrays, custom array/object prototypes, cycles, repeated references, non-finite numbers and values exceeding the snapshot traversal/byte ceilings. Broker request parameters are deeply frozen before dispatch, and validated response results are returned as deeply frozen snapshots. The storage-value validator independently rejects arrays with modified prototypes.

Proxy reflection traps may still execute while obtaining prototypes, keys and descriptors; exceptions fail closed. This remains an in-process adapter defence, not a sandbox. The host transport must parse bounded JSON into inert data and authenticate/bind the transport to the session.


## Cancellation race and immutable dispatch regression coverage

The request path snapshots and deeply freezes broker parameters before dispatch. Caller cancellation is raced against the transport promise, so a transport that ignores AbortSignal cannot make a late response succeed after cancellation; the late result is not returned to the caller. Regression tests exercise a deferred transport that resolves only after the caller has cancelled and assert that the session remains active while the request stays rejected. These tests do not prove that the remote host stopped executing the operation; only host-side cancellation and runtime termination can provide that guarantee.


## Atomic lifecycle start admission

Initial capability grants are now staged and fully validated before any grant is committed to session state. A malformed or unsupported grant later in the start array cannot leave earlier grants partially installed or poison a subsequent valid start attempt. Regression coverage verifies that a rejected start leaves the session awaiting start with an empty grant set, and that a subsequent valid start succeeds.


## Diagnostics probe trust boundary

Platform diagnostics now snapshot capability-grant lists, host health summaries and storage estimates through bounded descriptor-based copying before reading fields. Probe snapshots reject getters/accessors, symbols, hidden properties, sparse or extended arrays, custom prototypes, cycles, repeated references, non-finite numbers, excessive traversal and oversized serialized data. Capability grants are limited to 16 exact `{id, version}` records; health and storage records reject unexpected fields. Invalid capability data is reported as unverified rather than treated as a grant; invalid health data produces a warning and invalid storage estimates remain unavailable. This protects the diagnostics reporting layer from malformed injected probes; it does not replace host-session authentication or broker-side validation.

## Lifecycle event freshness limitation

The current draft v1 lifecycle event shape has no host-issued monotonic event sequence, event identifier, session epoch or authenticated session-context field. The adapter can reject invalid state transitions and duplicate starts, and request responses are correlated to locally generated request IDs, but it cannot independently distinguish a replayed/stale permission or host-state event from a fresh event. Do not infer event freshness from arrival order alone. A future host-coordinated protocol revision must define authenticated session binding plus monotonic event sequencing/epoch semantics before stale-event rejection can be claimed. No incompatible wire-field requirement has been added to this draft in Device 2.

## Broker concurrency and caller abort-signal cleanup

Caller-provided cancellation inputs must expose the complete structural AbortSignal surface used by the broker (`aborted`, `addEventListener`, and `removeEventListener`) before a request is admitted. Cleanup of a caller-supplied listener is isolated so a broken external signal cannot replace a validated broker result or mask the request's original failure. Regression tests cover incomplete signal rejection before dispatch and cleanup failure containment. Concurrent broker requests remain independently tracked: revoking one capability aborts only requests requiring that capability, while unrelated authorised requests can complete. This is adapter-level concurrency evidence, not remote host cancellation proof.

## Proposed lifecycle freshness v2 — isolated reference guard

The backward-compatible host-coordinated proposal is recorded in [LIFECYCLE_FRESHNESS_PROPOSAL.md](LIFECYCLE_FRESHNESS_PROPOSAL.md). It preserves the exact v1 envelope and introduces a separately negotiated v2 authenticated session epoch, monotonic event sequence, unique event ID and epoch-bound broker request/response correlation. Sequence gaps force fail-closed resynchronization under a new authenticated epoch; v1 remains explicitly freshness-unverified.

`src/lifecycle-freshness.js` implements only the deterministic local metadata gate. It is deliberately not connected to `createHostSession` and does not authenticate the channel, host, plugin or envelope. Its tests establish local rejection behaviour for stale epochs, duplicate IDs/sequences, gaps, malformed metadata and bounded replay memory—not host replay resistance. Host approval, authenticated channel binding, broker enforcement and Android integration remain mandatory.
