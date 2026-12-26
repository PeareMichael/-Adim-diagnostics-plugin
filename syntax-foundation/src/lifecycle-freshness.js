"use strict";

// Optional v2 freshness gate. It is deliberately not wired into syntax.plugin/1.
// The caller must supply an event only after host authentication and session binding.
function failure(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function createLifecycleFreshnessGuard(options = {}) {
  const epoch = options.sessionEpoch;
  const initialSequence = options.initialSequence === undefined ? 0 : options.initialSequence;
  const maxRememberedEventIds = options.maxRememberedEventIds === undefined ? 1024 : options.maxRememberedEventIds;

  if (typeof epoch !== "string" || epoch.length < 16 || epoch.length > 256) {
    throw new TypeError("sessionEpoch must be a bounded opaque host-issued value");
  }
  if (!Number.isSafeInteger(initialSequence) || initialSequence < 0 ||
      !Number.isSafeInteger(maxRememberedEventIds) || maxRememberedEventIds < 1 || maxRememberedEventIds > 8192) {
    throw new RangeError("Invalid lifecycle freshness guard limits");
  }

  let lastSequence = initialSequence;
  let desynchronized = false;
  const eventIds = new Set();

  function accept(metadata) {
    if (desynchronized) throw failure("LIFECYCLE_RESYNC_REQUIRED", "Lifecycle stream requires authenticated resynchronization.");
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
      throw failure("INVALID_LIFECYCLE_METADATA", "Lifecycle freshness metadata must be an object.");
    }
    const keys = Reflect.ownKeys(metadata);
    if (keys.length !== 3 || keys.some(key => typeof key !== "string") ||
        !Object.hasOwn(metadata, "sessionEpoch") || !Object.hasOwn(metadata, "sequence") ||
        !Object.hasOwn(metadata, "eventId")) {
      throw failure("INVALID_LIFECYCLE_METADATA", "Lifecycle freshness metadata has an invalid shape.");
    }
    const descriptors = Object.getOwnPropertyDescriptors(metadata);
    for (const key of ["sessionEpoch", "sequence", "eventId"]) {
      const descriptor = descriptors[key];
      if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
        throw failure("INVALID_LIFECYCLE_METADATA", "Lifecycle freshness metadata must contain data properties only.");
      }
    }
    const { sessionEpoch, sequence, eventId } = metadata;
    if (sessionEpoch !== epoch) throw failure("STALE_SESSION_EPOCH", "Lifecycle event belongs to a different session epoch.");
    if (!Number.isSafeInteger(sequence) || sequence < 1 ||
        typeof eventId !== "string" || eventId.length < 1 || eventId.length > 128) {
      throw failure("INVALID_LIFECYCLE_METADATA", "Lifecycle sequence or event identifier is invalid.");
    }
    if (eventIds.has(eventId) || sequence <= lastSequence) {
      throw failure("LIFECYCLE_REPLAY", "Duplicate or stale lifecycle event rejected.");
    }
    if (lastSequence >= Number.MAX_SAFE_INTEGER || sequence !== lastSequence + 1) {
      desynchronized = true;
      throw failure("LIFECYCLE_GAP", "Lifecycle sequence gap detected; authenticated resynchronization is required.");
    }
    if (eventIds.size >= maxRememberedEventIds) {
      desynchronized = true;
      throw failure("LIFECYCLE_RESYNC_REQUIRED", "Lifecycle replay window exhausted; authenticated resynchronization is required.");
    }
    lastSequence = sequence;
    eventIds.add(eventId);
    return Object.freeze({ accepted: true, sessionEpoch: epoch, sequence });
  }

  return Object.freeze({
    accept,
    get lastSequence() { return lastSequence; },
    get desynchronized() { return desynchronized; }
  });
}

module.exports = { createLifecycleFreshnessGuard };
