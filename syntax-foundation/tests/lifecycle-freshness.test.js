"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createLifecycleFreshnessGuard } = require("../src/lifecycle-freshness");

const EPOCH = "host-session-epoch-0001";

test("freshness guard accepts only the next event in the bound epoch", () => {
  const guard = createLifecycleFreshnessGuard({ sessionEpoch: EPOCH });
  assert.deepEqual(guard.accept({ sessionEpoch: EPOCH, sequence: 1, eventId: "evt-1" }), {
    accepted: true, sessionEpoch: EPOCH, sequence: 1
  });
  assert.equal(guard.lastSequence, 1);
  assert.equal(guard.desynchronized, false);
  assert.equal(Object.isFrozen(guard.accept({ sessionEpoch: EPOCH, sequence: 2, eventId: "evt-2" })), true);
});

test("freshness guard rejects replayed sequence and duplicate event identifiers", () => {
  const guard = createLifecycleFreshnessGuard({ sessionEpoch: EPOCH });
  guard.accept({ sessionEpoch: EPOCH, sequence: 1, eventId: "evt-1" });
  assert.throws(
    () => guard.accept({ sessionEpoch: EPOCH, sequence: 1, eventId: "evt-new" }),
    error => error.code === "LIFECYCLE_REPLAY"
  );
  assert.throws(
    () => guard.accept({ sessionEpoch: EPOCH, sequence: 2, eventId: "evt-1" }),
    error => error.code === "LIFECYCLE_REPLAY"
  );
  assert.equal(guard.lastSequence, 1);
});

test("freshness guard rejects events from a previous or different session epoch", () => {
  const guard = createLifecycleFreshnessGuard({ sessionEpoch: EPOCH });
  assert.throws(
    () => guard.accept({ sessionEpoch: "host-session-epoch-old", sequence: 1, eventId: "evt-old" }),
    error => error.code === "STALE_SESSION_EPOCH"
  );
  assert.equal(guard.lastSequence, 0);
});

test("a sequence gap fails closed and requires a new authenticated guard", () => {
  const guard = createLifecycleFreshnessGuard({ sessionEpoch: EPOCH });
  assert.throws(
    () => guard.accept({ sessionEpoch: EPOCH, sequence: 2, eventId: "evt-2" }),
    error => error.code === "LIFECYCLE_GAP"
  );
  assert.equal(guard.desynchronized, true);
  assert.throws(
    () => guard.accept({ sessionEpoch: EPOCH, sequence: 1, eventId: "evt-1" }),
    error => error.code === "LIFECYCLE_RESYNC_REQUIRED"
  );
});

test("freshness guard rejects accessor-backed and extended metadata without invoking getters", () => {
  const guard = createLifecycleFreshnessGuard({ sessionEpoch: EPOCH });
  let getterCalls = 0;
  const metadata = { sessionEpoch: EPOCH, sequence: 1 };
  Object.defineProperty(metadata, "eventId", {
    enumerable: true,
    get() { getterCalls++; return "evt-1"; }
  });
  assert.throws(
    () => guard.accept(metadata),
    error => error.code === "INVALID_LIFECYCLE_METADATA"
  );
  assert.equal(getterCalls, 0);
  assert.throws(
    () => guard.accept({ sessionEpoch: EPOCH, sequence: 1, eventId: "evt-1", extra: true }),
    error => error.code === "INVALID_LIFECYCLE_METADATA"
  );
});

test("freshness guard bounds replay memory and requires authenticated resynchronization", () => {
  const guard = createLifecycleFreshnessGuard({ sessionEpoch: EPOCH, maxRememberedEventIds: 1 });
  guard.accept({ sessionEpoch: EPOCH, sequence: 1, eventId: "evt-1" });
  assert.throws(
    () => guard.accept({ sessionEpoch: EPOCH, sequence: 2, eventId: "evt-2" }),
    error => error.code === "LIFECYCLE_RESYNC_REQUIRED"
  );
  assert.equal(guard.desynchronized, true);
});

test("freshness guard validates host epoch and sequence bounds at construction", () => {
  assert.throws(() => createLifecycleFreshnessGuard({ sessionEpoch: "short" }), /sessionEpoch/);
  assert.throws(() => createLifecycleFreshnessGuard({ sessionEpoch: EPOCH, initialSequence: -1 }), /limits/);
  assert.throws(() => createLifecycleFreshnessGuard({ sessionEpoch: EPOCH, maxRememberedEventIds: 9000 }), /limits/);
});
