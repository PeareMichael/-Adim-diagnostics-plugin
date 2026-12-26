"use strict";

const crypto = require("node:crypto");

const PACKAGE_PREFLIGHT_SCHEMA = "syntax.plugin-package-preflight/0.5.0-draft";
const MAX_PACKAGE_FILES = 200;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_BYTES = 16 * 1024 * 1024;
const IDENTIFIER = /^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9-]*){2,}$/;
const SEMVER = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const SHA256 = /^[a-f0-9]{64}$/;
const CAPABILITIES = new Set([
  "ui.panel.present@1",
  "storage.private@1",
  "health.summary.read@1"
]);

const TYPED_ARRAY_PROTOTYPE = Object.getPrototypeOf(Uint8Array.prototype);
const TYPED_ARRAY_LENGTH_GETTER = Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTOTYPE, "length").get;

function copyBufferSafely(value) {
  let length;
  try {
    length = TYPED_ARRAY_LENGTH_GETTER.call(value);
  } catch (_) {
    fail("PAYLOAD_INVENTORY_INVALID", "Payload bytes are not a valid typed-array buffer.");
  }
  if (!Number.isSafeInteger(length) || length < 0 || length > MAX_FILE_BYTES) {
    fail("PACKAGE_SIZE_LIMIT", "Payload file exceeds the per-file preflight size limit.");
  }
  const copy = Buffer.alloc(length);
  try {
    Uint8Array.prototype.set.call(copy, value);
  } catch (_) {
    fail("PAYLOAD_INVENTORY_INVALID", "Payload bytes could not be copied safely.");
  }
  return copy;
}

class PackageAdmissionError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "PackageAdmissionError";
    this.code = code;
  }
}

function fail(code, message) {
  throw new PackageAdmissionError(code, message);
}

function exactRecord(value, keys, code) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    fail(code, "Package evidence contains an invalid record shape.");
  }
  try {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      fail(code, "Package evidence contains an invalid record prototype.");
    }
    const ownKeys = Reflect.ownKeys(value);
    if (ownKeys.length !== keys.length ||
        ownKeys.some(key => typeof key !== "string" || !keys.includes(key))) {
      fail(code, "Package evidence contains unknown or missing record fields.");
    }
    const snapshot = Object.create(null);
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
        fail(code, "Package evidence records must contain enumerable data fields only.");
      }
      Object.defineProperty(snapshot, key, {
        value: descriptor.value, enumerable: true, writable: false, configurable: false
      });
    }
    return snapshot;
  } catch (error) {
    if (error instanceof PackageAdmissionError) throw error;
    fail(code, "Package evidence record could not be inspected safely.");
  }
}

function denseArray(value, maximum, code) {
  if (!Array.isArray(value)) fail(code, "Package evidence contains an invalid list.");
  try {
    const keys = Reflect.ownKeys(value);
    const lengthDescriptor = Object.getOwnPropertyDescriptor(value, "length");
    const length = lengthDescriptor && lengthDescriptor.value;
    if (Object.getPrototypeOf(value) !== Array.prototype ||
        !lengthDescriptor || !Object.hasOwn(lengthDescriptor, "value") ||
        !Number.isSafeInteger(length) || length < 0 || length > maximum ||
        keys.length !== length + 1 ||
        keys.some(key => typeof key === "symbol" ||
          (key !== "length" && !/^(0|[1-9][0-9]*)$/.test(key)))) {
      fail(code, "Package evidence list is sparse, extended or over its limit.");
    }
    const result = [];
    for (let index = 0; index < length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
        fail(code, "Package evidence list must contain data values only.");
      }
      result.push(descriptor.value);
    }
    return result;
  } catch (error) {
    if (error instanceof PackageAdmissionError) throw error;
    fail(code, "Package evidence list could not be inspected safely.");
  }
}

function validSemver(value) {
  return typeof value === "string" && SEMVER.test(value);
}

function compareSemver(left, right) {
  const a = left.split(".").map(BigInt);
  const b = right.split(".").map(BigInt);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] < b[index]) return -1;
    if (a[index] > b[index]) return 1;
  }
  return 0;
}

function validPackagePath(value) {
  if (typeof value !== "string" || value.length < 8 || value.length > 240 ||
      !value.startsWith("plugin/") || !/^[A-Za-z0-9._/-]+$/.test(value) ||
      value.includes("\\") || value.startsWith("/") || value.endsWith("/")) return false;
  const parts = value.split("/");
  return parts.every(part => part.length > 0 && part !== "." && part !== "..");
}

function validUtcTimestamp(value) {
  if (typeof value !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value)) return false;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/.exec(value);
  return Boolean(match) &&
    date.getUTCFullYear() === Number(match[1]) &&
    date.getUTCMonth() + 1 === Number(match[2]) &&
    date.getUTCDate() === Number(match[3]) &&
    date.getUTCHours() === Number(match[4]) &&
    date.getUTCMinutes() === Number(match[5]) &&
    date.getUTCSeconds() === Number(match[6]);
}

function validateManifest(manifest) {
  const fields = [
    "manifestVersion", "id", "version", "name", "description", "publisher",
    "entry", "runtime", "hostApi", "requestedCapabilities", "dependencies",
    "files", "dataSchemaVersion"
  ];
  manifest = exactRecord(manifest, fields, "MANIFEST_INVALID");
  if (manifest.manifestVersion !== 1 ||
      typeof manifest.id !== "string" || manifest.id.length > 253 || !IDENTIFIER.test(manifest.id) ||
      !validSemver(manifest.version) ||
      typeof manifest.name !== "string" || manifest.name.length < 1 || manifest.name.length > 80 ||
      typeof manifest.description !== "string" || manifest.description.length < 1 || manifest.description.length > 256) {
    fail("MANIFEST_INVALID", "Package manifest fields are invalid.");
  }

  const publisher = exactRecord(manifest.publisher, ["id", "displayName"], "MANIFEST_INVALID");
  if (typeof publisher.id !== "string" || publisher.id.length > 253 || !IDENTIFIER.test(publisher.id) ||
      typeof publisher.displayName !== "string" || publisher.displayName.length < 1 || publisher.displayName.length > 80) {
    fail("MANIFEST_INVALID", "Package publisher metadata is invalid.");
  }

  const runtime = exactRecord(manifest.runtime, ["name", "version"], "MANIFEST_INVALID");
  if (!validPackagePath(manifest.entry) ||
      runtime.name !== "syntax-js-sandbox" || runtime.version !== "1") {
    fail("MANIFEST_INVALID", "Package entry or runtime declaration is invalid.");
  }

  const hostApi = exactRecord(manifest.hostApi, ["minimum", "maximumExclusive"], "MANIFEST_INVALID");
  if (!validSemver(hostApi.minimum) || !validSemver(hostApi.maximumExclusive) ||
      compareSemver(hostApi.minimum, hostApi.maximumExclusive) >= 0) {
    fail("MANIFEST_INVALID", "Package host API range is invalid.");
  }

  const requested = denseArray(manifest.requestedCapabilities, 16, "MANIFEST_INVALID");
  const seenCapabilities = new Set();
  for (const rawCapability of requested) {
    const capability = exactRecord(rawCapability, ["id", "version", "reason"], "MANIFEST_INVALID");
    if (typeof capability.id !== "string" || capability.id.length > 96 ||
        !/^[a-z][a-z0-9]*(?:[.][a-z][a-z0-9-]*)+$/.test(capability.id) ||
        typeof capability.version !== "number" || !Number.isSafeInteger(capability.version) || capability.version < 1 ||
        typeof capability.reason !== "string" || capability.reason.length < 1 || capability.reason.length > 160 ||
        seenCapabilities.has(capability.id)) {
      fail("CAPABILITY_DECLARATION_INVALID", "Package requests an invalid, duplicate or unknown capability.");
    }
    const key = capability.id + "@" + capability.version;
    if (!CAPABILITIES.has(key)) {
      fail("CAPABILITY_DECLARATION_INVALID", "Package requests an invalid, duplicate or unknown capability.");
    }
    seenCapabilities.add(capability.id);
  }

  const dependencies = denseArray(manifest.dependencies, 0, "MANIFEST_INVALID");
  if (dependencies.length !== 0) fail("MANIFEST_INVALID", "Package dependencies are not supported by this contract.");

  const declaredFiles = denseArray(manifest.files, MAX_PACKAGE_FILES, "MANIFEST_INVALID");
  if (declaredFiles.length < 1) fail("MANIFEST_INVALID", "Package file inventory must not be empty.");
  const inventory = new Map();
  const foldedPaths = new Set();
  let declaredTotal = 0;
  for (const rawItem of declaredFiles) {
    const item = exactRecord(rawItem, ["path", "size", "sha256"], "MANIFEST_INVALID");
    if (!validPackagePath(item.path) || !Number.isSafeInteger(item.size) ||
        item.size < 0 || item.size > MAX_FILE_BYTES || typeof item.sha256 !== "string" ||
        !SHA256.test(item.sha256)) {
      fail("MANIFEST_INVALID", "Package file inventory entry is invalid.");
    }
    const folded = item.path.toLowerCase();
    if (inventory.has(item.path) || foldedPaths.has(folded)) {
      fail("PACKAGE_PATH_COLLISION", "Package file inventory contains duplicate or case-colliding paths.");
    }
    inventory.set(item.path, Object.freeze({ size: item.size, sha256: item.sha256 }));
    foldedPaths.add(folded);
    declaredTotal += item.size;
    if (declaredTotal > MAX_TOTAL_BYTES) {
      fail("PACKAGE_SIZE_LIMIT", "Package expanded content exceeds the preflight size limit.");
    }
  }
  if (!inventory.has(manifest.entry)) {
    fail("ENTRY_NOT_IN_INVENTORY", "Package entry point is absent from its file inventory.");
  }

  if (!Number.isSafeInteger(manifest.dataSchemaVersion) ||
      manifest.dataSchemaVersion < 1 || manifest.dataSchemaVersion > 2147483647) {
    fail("MANIFEST_INVALID", "Package data schema version is invalid.");
  }

  return { pluginId: manifest.id, pluginVersion: manifest.version, publisherId: publisher.id, inventory, declaredTotal };
}

function validatePublisherStatement(statement, manifest) {
  const fields = [
    "format", "pluginId", "pluginVersion", "publisherId", "manifestSha256",
    "payloadInventorySha256", "packageFormat", "keyId", "createdAt", "signatureAlgorithm"
  ];
  statement = exactRecord(statement, fields, "PUBLISHER_STATEMENT_INVALID");
  if (statement.format !== "syntax-publisher-statement/1" ||
      statement.packageFormat !== "syntax-plugin-zip/1" ||
      statement.signatureAlgorithm !== "Ed25519" ||
      statement.pluginId !== manifest.id ||
      statement.pluginVersion !== manifest.version ||
      statement.publisherId !== manifest.publisherId ||
      typeof statement.keyId !== "string" || statement.keyId.length < 1 || statement.keyId.length > 128 ||
      typeof statement.manifestSha256 !== "string" || !SHA256.test(statement.manifestSha256) ||
      typeof statement.payloadInventorySha256 !== "string" || !SHA256.test(statement.payloadInventorySha256) ||
      !validUtcTimestamp(statement.createdAt)) {
    fail("PUBLISHER_STATEMENT_INVALID", "Publisher statement shape or manifest identity binding is invalid.");
  }
}

function createPackageAdmissionPreflight(input) {
  input = exactRecord(input, ["manifest", "publisherStatement", "payloadFiles"], "ADMISSION_INPUT_INVALID");
  const manifest = validateManifest(input.manifest);
  validatePublisherStatement(input.publisherStatement, {
    id: manifest.pluginId,
    version: manifest.pluginVersion,
    publisherId: manifest.publisherId
  });

  const payloadFiles = denseArray(input.payloadFiles, MAX_PACKAGE_FILES, "PAYLOAD_INVENTORY_INVALID");
  if (payloadFiles.length !== manifest.inventory.size) {
    fail("PAYLOAD_INVENTORY_MISMATCH", "Payload file count does not match the manifest inventory.");
  }
  const observedPaths = new Set();
  const foldedPaths = new Set();
  let totalBytes = 0;
  const verifiedFiles = [];

  for (const rawPayload of payloadFiles) {
    const payload = exactRecord(rawPayload, ["path", "bytes"], "PAYLOAD_INVENTORY_INVALID");
    if (!validPackagePath(payload.path) || !Buffer.isBuffer(payload.bytes)) {
      fail("PAYLOAD_INVENTORY_INVALID", "Payload entry must have a canonical path and Buffer content.");
    }
    const folded = payload.path.toLowerCase();
    if (observedPaths.has(payload.path) || foldedPaths.has(folded)) {
      fail("PACKAGE_PATH_COLLISION", "Payload contains duplicate or case-colliding paths.");
    }
    const declared = manifest.inventory.get(payload.path);
    if (!declared) fail("PAYLOAD_INVENTORY_MISMATCH", "Payload contains a path absent from the manifest.");
    const content = copyBufferSafely(payload.bytes);
    const digest = crypto.createHash("sha256").update(content).digest("hex");
    if (content.length !== declared.size || digest !== declared.sha256) {
      fail("PAYLOAD_DIGEST_MISMATCH", "Payload file size or SHA-256 does not match the manifest.");
    }
    totalBytes += content.length;
    if (totalBytes > MAX_TOTAL_BYTES) {
      fail("PACKAGE_SIZE_LIMIT", "Payload exceeds the aggregate preflight size limit.");
    }
    observedPaths.add(payload.path);
    foldedPaths.add(folded);
    verifiedFiles.push(Object.freeze({ path: payload.path, size: content.length, sha256: digest }));
  }

  return Object.freeze({
    schema: PACKAGE_PREFLIGHT_SCHEMA,
    status: "preflight-incomplete",
    plugin: Object.freeze({ id: manifest.pluginId, version: manifest.pluginVersion, publisherId: manifest.publisherId }),
    limits: Object.freeze({
      fileCount: payloadFiles.length,
      expandedBytes: totalBytes,
      maxFiles: MAX_PACKAGE_FILES,
      maxFileBytes: MAX_FILE_BYTES,
      maxExpandedBytes: MAX_TOTAL_BYTES
    }),
    verifiedChecks: Object.freeze([
      "manifest-structure-and-semantic-rules",
      "host-api-range",
      "known-capability-declarations",
      "canonical-file-paths-and-collision-checks",
      "entry-point-inventory-membership",
      "payload-file-count-size-and-sha256"
    ]),
    verifiedFiles: Object.freeze(verifiedFiles),
    unverifiedRequirements: Object.freeze([
      "raw-manifest-byte-and-duplicate-json-key-verification",
      "archive-format-parsing-and-central-directory-validation",
      "archive-compression-ratio-and-compressed-size-limits",
      "archive-symlink-and-hardlink-rejection",
      "publisher-signature-verification",
      "publisher-key-trust-and-revocation",
      "publisher-statement-digest-binding",
      "host-private-staging-and-atomic-rollback",
      "host-runtime-admission-and-user-consent"
    ]),
    actions: Object.freeze([])
  });
}


// Safe caller-facing result wrapper: never leaks stack traces or untrusted input values.
function inspectPackageAdmission(input) {
  try {
    const report = createPackageAdmissionPreflight(input);
    return Object.freeze({
      status: "preflight-incomplete",
      report,
      error: null,
      actions: Object.freeze([])
    });
  } catch (error) {
    const known = error instanceof PackageAdmissionError;
    return Object.freeze({
      status: "rejected",
      report: null,
      error: Object.freeze({
        code: known ? error.code : "ADMISSION_INTERNAL_ERROR",
        message: known ? error.message : "Package evidence could not be inspected safely."
      }),
      actions: Object.freeze([])
    });
  }
}

module.exports = {
  PACKAGE_PREFLIGHT_SCHEMA,
  MAX_PACKAGE_FILES,
  MAX_FILE_BYTES,
  MAX_TOTAL_BYTES,
  PackageAdmissionError,
  createPackageAdmissionPreflight,
  inspectPackageAdmission
};
