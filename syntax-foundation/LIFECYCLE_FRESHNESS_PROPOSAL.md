# Lifecycle freshness protocol proposal (host-coordinated, draft)

**Status:** Device 2 proposal only; not an approved host contract.  
**Compatibility rule:** Do not change the exact `syntax.plugin/1` envelope or silently accept additional v1 fields.  
**Scope:** SYNTAX host lifecycle and broker session freshness. This proposal does not apply to EXTENZA.

## Problem statement

Draft v1 lifecycle messages carry no authenticated host session epoch, event identifier or monotonic event sequence. The adapter can validate event shape and local state transitions, but cannot distinguish a delayed or replayed permission/host-state event from a fresh event. Arrival order at the plugin is not proof of origin or freshness. Local request IDs correlate responses within one adapter instance; they do not authenticate the transport or prevent a response from another host session being injected.

The current Device 2 implementation therefore must not claim replay resistance or authenticated lifecycle freshness.

## Compatibility and negotiation

1. Freeze the existing `syntax.plugin/1` schema and its exact-field validation. Do not add optional fields to v1 and do not reinterpret `sessionContext` as a credential.
2. Introduce a separately versioned `syntax.plugin/2` envelope behind explicit host/plugin protocol negotiation. A v1-only host continues to use the existing adapter path; it does not gain freshness guarantees by fallback.
3. Negotiate the protocol and freshness feature set inside the host-authenticated channel before lifecycle delivery. Bind the negotiated protocol, plugin identity, host identity and session epoch to that authenticated channel.
4. Expose the selected mode to diagnostics as `authenticated-freshness-v2` or `legacy-v1-unverified`. Never report v1 as freshness-verified.
5. Roll out host support first in a compatibility mode, then enable v2 for plugins that advertise support. Do not silently downgrade a v2-required session after authentication or a protocol error.

## Proposed v2 event envelope

The following is illustrative, not a committed JSON schema:

```json
{
  "protocol": "syntax.plugin/2",
  "type": "event",
  "session": {
    "id": "opaque-session-handle",
    "epoch": "fresh-host-issued-epoch"
  },
  "sequence": 1,
  "eventId": "opaque-unique-event-id",
  "event": "lifecycle.permission_changed",
  "params": {
    "capabilityId": "health.summary.read",
    "version": 1,
    "granted": false
  }
}
```

The host must authenticate the complete canonical envelope (including protocol, session ID, epoch, sequence, event ID, event name and parameters) before the adapter sees it. Prefer the authenticated host-to-plugin channel with explicit channel/session binding. If messages cross an independently replayable boundary, the host must define canonical serialization and a cryptographically authenticated integrity mechanism with key lifecycle, rotation and audience binding. A plain JSON field, random-looking identifier, timestamp, or plugin-supplied boolean is not authentication.

## Freshness and replay rules

- The host creates a new unpredictable epoch for every authenticated runtime session. Epochs are never reused.
- Sequence numbers are positive safe integers, start at 1 per epoch, and increase by exactly one for each delivered lifecycle event on that session stream.
- Event IDs are unique within the epoch. A repeated ID or sequence is rejected.
- A sequence less than or equal to the last accepted sequence is stale/replayed and rejected without mutating state.
- A sequence gap is not repaired by guessing or accepting the newest event. Mark the stream desynchronized, cancel pending broker requests, reject new privileged requests, and require an authenticated resynchronization handshake.
- A resynchronization handshake supplies a new epoch and an authoritative complete snapshot of host state and grants. The adapter constructs a new guard/session; it never resets the old sequence counter in place.
- A session stop, update, uninstall, host identity change, authentication failure or epoch change invalidates the old session immediately. Late events and responses from the old epoch are rejected.
- Keep only a bounded event-ID replay window. Sequence monotonicity is the primary replay control; exhausting the bounded identifier window forces resynchronization rather than unbounded memory growth.

## Broker request/response binding

Every v2 broker request and response must carry the authenticated session ID and epoch in addition to the existing request correlation ID. The host broker verifies that the request belongs to the active epoch and that the capability is currently granted at dispatch time. The response must match the same epoch, request ID and method. A late response from an invalidated epoch is discarded even if its request ID matches.

Capability revocation and session invalidation are atomic from the broker's perspective: revoke the grant, cancel matching pending operations, and prevent queued-but-not-yet-dispatched work from starting. Session teardown cancels all pending work. Host-side cancellation and runtime termination remain necessary; aborting the plugin-side promise alone is not proof that remote execution stopped.

## Adapter implementation and trust boundary

`src/lifecycle-freshness.js` is an isolated, deterministic guard for the proposed metadata rules. It is not connected to the v1 `createHostSession` path and does not authenticate messages. Its caller is responsible for supplying data only after host authentication and session binding. It rejects wrong epochs, duplicate/stale events, sequence gaps, accessors and unexpected metadata fields; a gap or exhausted replay window permanently desynchronizes that guard instance.

The existing v1 adapter remains unchanged. This separation prevents a local prototype from silently changing the draft host wire contract or implying that a host which does not implement v2 has become replay-resistant.

## Host-coordinated acceptance gates

- [ ] Host and plugin owners approve the v2 schema, negotiation and downgrade rules.
- [ ] Host provides authenticated identity and channel/session binding before lifecycle messages are delivered.
- [ ] Host issues a fresh non-reused epoch and strictly monotonic per-session sequence.
- [ ] Host authenticates the complete envelope and rejects cross-session injection.
- [ ] Host broker binds requests/responses to session epoch and request ID.
- [ ] Duplicate, stale, wrong-epoch, gap, reordered, delayed and post-stop event tests pass in host integration.
- [ ] Revocation/stop/update races prevent queued work and late results from changing state.
- [ ] Authenticated resynchronization installs an authoritative snapshot under a new epoch.
- [ ] Diagnostics accurately distinguish verified v2 from legacy v1-unverified.
- [ ] Real Android host integration and physical-device tests pass.

Until these gates are met, Device 2 remains a source-level simulation/prototype. No real host authentication, replay protection, remote cancellation or runtime isolation is established by the local guard tests.
