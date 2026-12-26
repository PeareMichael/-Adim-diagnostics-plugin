"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {
  PACKAGE_PREFLIGHT_SCHEMA,
  MAX_FILE_BYTES,
  MAX_TOTAL_BYTES,
  PackageAdmissionError,
  createPackageAdmissionPreflight
} = require("../src/package-admission");

function validEvidence(content = Buffer.from("module.exports = {};")) {
  const bytes = Buffer.from(content);
  const digest = crypto.createHash("sha256").update(bytes).digest("hex");
  return {
    manifest: {
      manifestVersion: 1,
      id: "org.example.syntax.sample",
      version: "1.0.0",
      name: "Sample Plugin",
      description: "Preflight test fixture.",
      publisher: { id: "org.example.publisher", displayName: "Example Publisher" },
      entry: "plugin/main.js",
      runtime: { name: "syntax-js-sandbox", version: "1" },
      hostApi: { minimum: "1.0.0", maximumExclusive: "2.0.0" },
      requestedCapabilities: [{ id: "ui.panel.present", version: 1, reason: "Show a bounded panel." }],
      dependencies: [],
      files: [{ path: "plugin/main.js", size: bytes.length, sha256: digest }],
      dataSchemaVersion: 1
    },
    publisherStatement: {
      format: "syntax-publisher-statement/1",
      pluginId: "org.example.syntax.sample",
      pluginVersion: "1.0.0",
      publisherId: "org.example.publisher",
      manifestSha256: "a".repeat(64),
      payloadInventorySha256: "b".repeat(64),
      packageFormat: "syntax-plugin-zip/1",
      keyId: "fixture-key-not-trusted",
      createdAt: "2026-12-24T00:00:00Z",
      signatureAlgorithm: "Ed25519"
    },
    payloadFiles: [{ path: "plugin/main.js", bytes }]
  };
}

test("PMS 0.5 verifies bounded manifest semantics and payload content digests without installing", () => {
  const report = createPackageAdmissionPreflight(validEvidence());
  assert.equal(report.schema, PACKAGE_PREFLIGHT_SCHEMA);
  assert.equal(report.status, "preflight-incomplete");
  assert.equal(report.plugin.id, "org.example.syntax.sample");
  assert.equal(report.limits.fileCount, 1);
  assert.equal(report.verifiedFiles[0].path, "plugin/main.js");
  assert.ok(report.verifiedChecks.includes("payload-file-count-size-and-sha256"));
  assert.ok(report.unverifiedRequirements.includes("publisher-signature-verification"));
  assert.deepEqual(report.actions, []);
  assert.equal(Object.isFrozen(report), true);
  assert.equal(Object.isFrozen(report.verifiedFiles), true);
});

test("PMS 0.5 rejects payload byte tampering and declared size mismatch", () => {
  const tampered = validEvidence();
  tampered.payloadFiles[0].bytes = Buffer.from("changed");
  assert.throws(() => createPackageAdmissionPreflight(tampered),
    error => error instanceof PackageAdmissionError && error.code === "PAYLOAD_DIGEST_MISMATCH");
  const wrongSize = validEvidence();
  wrongSize.manifest.files[0].size += 1;
  assert.throws(() => createPackageAdmissionPreflight(wrongSize),
    error => error.code === "PAYLOAD_DIGEST_MISMATCH");
});

test("PMS 0.5 rejects missing, extra, duplicate and case-colliding payload paths", () => {
  const missing = validEvidence();
  missing.payloadFiles = [];
  assert.throws(() => createPackageAdmissionPreflight(missing), error => error.code === "PAYLOAD_INVENTORY_MISMATCH");
  const extra = validEvidence();
  extra.payloadFiles.push({ path: "plugin/extra.js", bytes: Buffer.alloc(0) });
  assert.throws(() => createPackageAdmissionPreflight(extra), error => error.code === "PAYLOAD_INVENTORY_MISMATCH");
  const duplicate = validEvidence();
  duplicate.manifest.files.push({ ...duplicate.manifest.files[0] });
  duplicate.payloadFiles.push({ ...duplicate.payloadFiles[0] });
  assert.throws(() => createPackageAdmissionPreflight(duplicate), error => error.code === "PACKAGE_PATH_COLLISION");
  const collision = validEvidence();
  collision.manifest.files.push({
    path: "plugin/Main.js", size: 0,
    sha256: crypto.createHash("sha256").update(Buffer.alloc(0)).digest("hex")
  });
  collision.payloadFiles.push({ path: "plugin/Main.js", bytes: Buffer.alloc(0) });
  assert.throws(() => createPackageAdmissionPreflight(collision), error => error.code === "PACKAGE_PATH_COLLISION");
});

test("PMS 0.5 rejects traversal, absolute, backslash and non-plugin paths", () => {
  for (const path of [
    "plugin/../escape.js", "plugin//main.js", "plugin/./main.js",
    "plugin\\..\\escape.js", "/plugin/main.js", "other/main.js"
  ]) {
    const evidence = validEvidence();
    evidence.manifest.entry = path;
    evidence.manifest.files[0].path = path;
    evidence.payloadFiles[0].path = path;
    assert.throws(() => createPackageAdmissionPreflight(evidence),
      error => error.code === "MANIFEST_INVALID");
  }
});

test("PMS 0.5 rejects unknown capabilities and invalid host API ranges", () => {
  const unknown = validEvidence();
  unknown.manifest.requestedCapabilities[0].id = "network.fetch";
  assert.throws(() => createPackageAdmissionPreflight(unknown),
    error => error.code === "CAPABILITY_DECLARATION_INVALID");
  const range = validEvidence();
  range.manifest.hostApi.minimum = "2.0.0";
  assert.throws(() => createPackageAdmissionPreflight(range),
    error => error.code === "MANIFEST_INVALID");
});

test("PMS 0.5 binds publisher statement identity but never claims trust", () => {
  const mismatch = validEvidence();
  mismatch.publisherStatement.publisherId = "org.example.attacker";
  assert.throws(() => createPackageAdmissionPreflight(mismatch),
    error => error.code === "PUBLISHER_STATEMENT_INVALID");
  const report = createPackageAdmissionPreflight(validEvidence());
  assert.ok(report.unverifiedRequirements.includes("publisher-key-trust-and-revocation"));
  assert.ok(report.unverifiedRequirements.includes("publisher-statement-digest-binding"));
});

test("PMS 0.5 rejects invalid UTC dates and malformed publisher statement fields", () => {
  const invalidDate = validEvidence();
  invalidDate.publisherStatement.createdAt = "2026-02-30T00:00:00Z";
  assert.throws(() => createPackageAdmissionPreflight(invalidDate),
    error => error.code === "PUBLISHER_STATEMENT_INVALID");
  const extra = validEvidence();
  extra.publisherStatement.extra = true;
  assert.throws(() => createPackageAdmissionPreflight(extra),
    error => error.code === "PUBLISHER_STATEMENT_INVALID");
});

test("PMS 0.5 enforces per-file and aggregate byte ceilings before admission", () => {
  const oversizedFile = validEvidence(Buffer.alloc(MAX_FILE_BYTES + 1));
  oversizedFile.manifest.files[0].size = MAX_FILE_BYTES + 1;
  assert.throws(() => createPackageAdmissionPreflight(oversizedFile),
    error => error.code === "MANIFEST_INVALID" || error.code === "PACKAGE_SIZE_LIMIT");
  const aggregate = validEvidence(Buffer.alloc(0));
  aggregate.manifest.files = Array.from({ length: 4 }, (_, index) => ({
    path: "plugin/file" + index + ".bin",
    size: 5 * 1024 * 1024,
    sha256: "0".repeat(64)
  }));
  aggregate.manifest.entry = "plugin/file0.bin";
  aggregate.payloadFiles = aggregate.manifest.files.map(file => ({
    path: file.path, bytes: Buffer.alloc(file.size)
  }));
  assert.throws(() => createPackageAdmissionPreflight(aggregate),
    error => error.code === "PACKAGE_SIZE_LIMIT" || error.code === "PAYLOAD_DIGEST_MISMATCH");
  assert.equal(MAX_TOTAL_BYTES, 16 * 1024 * 1024);
});

test("PMS 0.5 rejects accessors, sparse arrays and non-Buffer payloads without invoking getters", () => {
  let invoked = 0;
  const hostile = validEvidence();
  Object.defineProperty(hostile.manifest, "name", {
    enumerable: true, get() { invoked += 1; return "hostile"; }
  });
  assert.throws(() => createPackageAdmissionPreflight(hostile),
    error => error.code === "MANIFEST_INVALID");
  assert.equal(invoked, 0);
  const sparse = validEvidence();
  sparse.payloadFiles = new Array(1);
  assert.throws(() => createPackageAdmissionPreflight(sparse),
    error => error.code === "PAYLOAD_INVENTORY_INVALID");
  const nonBuffer = validEvidence();
  nonBuffer.payloadFiles[0].bytes = new Uint8Array([1, 2, 3]);
  assert.throws(() => createPackageAdmissionPreflight(nonBuffer),
    error => error.code === "PAYLOAD_INVENTORY_INVALID");
});

test("PMS 0.5 rejects malformed top-level evidence and records stable error codes", () => {
  assert.throws(() => createPackageAdmissionPreflight({}),
    error => error instanceof PackageAdmissionError && error.code === "ADMISSION_INPUT_INVALID");
  const evidence = validEvidence();
  evidence.manifest.unexpected = true;
  assert.throws(() => createPackageAdmissionPreflight(evidence),
    error => error.code === "MANIFEST_INVALID");
});


test("PMS 0.5 snapshots descriptor values without invoking Proxy get traps", () => {
  const evidence = validEvidence();
  let getTrapCalls = 0;
  evidence.manifest = new Proxy(evidence.manifest, {
    get(target, key, receiver) {
      getTrapCalls += 1;
      return Reflect.get(target, key, receiver);
    }
  });
  const report = createPackageAdmissionPreflight(evidence);
  assert.equal(report.status, "preflight-incomplete");
  assert.equal(getTrapCalls, 0);
});

test("PMS 0.5 rejects hostile Proxy reflection failures with stable typed errors", () => {
  const evidence = validEvidence();
  evidence.manifest = new Proxy(evidence.manifest, {
    ownKeys() { throw new Error("hostile reflection"); }
  });
  assert.throws(() => createPackageAdmissionPreflight(evidence),
    error => error instanceof PackageAdmissionError && error.code === "MANIFEST_INVALID");
});


test("PMS 0.5 snapshots array elements without invoking Proxy get traps", () => {
  const evidence = validEvidence();
  let getTrapCalls = 0;
  evidence.payloadFiles = new Proxy(evidence.payloadFiles, {
    get(target, key, receiver) {
      getTrapCalls += 1;
      return Reflect.get(target, key, receiver);
    }
  });
  const report = createPackageAdmissionPreflight(evidence);
  assert.equal(report.status, "preflight-incomplete");
  assert.equal(getTrapCalls, 0);
});

test("PMS 0.5 copies Buffer bytes using typed-array intrinsics without invoking own length accessors", () => {
  const evidence = validEvidence();
  let lengthGetterCalls = 0;
  Object.defineProperty(evidence.payloadFiles[0].bytes, "length", {
    configurable: true,
    get() { lengthGetterCalls += 1; throw new Error("hostile length getter"); }
  });
  const report = createPackageAdmissionPreflight(evidence);
  assert.equal(report.status, "preflight-incomplete");
  assert.equal(lengthGetterCalls, 0);
});


test("PMS 0.5 caller-facing wrapper distinguishes incomplete preflight from rejection", () => {
  const { inspectPackageAdmission } = require("../src/package-admission");
  const valid = inspectPackageAdmission(validEvidence());
  assert.equal(valid.status, "preflight-incomplete");
  assert.equal(valid.report.status, "preflight-incomplete");
  assert.equal(valid.error, null);
  assert.deepEqual(valid.actions, []);
  const invalid = inspectPackageAdmission({});
  assert.equal(invalid.status, "rejected");
  assert.equal(invalid.report, null);
  assert.equal(invalid.error.code, "ADMISSION_INPUT_INVALID");
  assert.equal("stack" in invalid.error, false);
  assert.deepEqual(invalid.actions, []);
});

test("PMS 0.5 caller-facing wrapper contains unexpected hostile inspection errors", () => {
  const { inspectPackageAdmission } = require("../src/package-admission");
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  const result = inspectPackageAdmission(revoked.proxy);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "ADMISSION_INTERNAL_ERROR");
  assert.equal(result.error.message, "Package evidence could not be inspected safely.");
  assert.equal("stack" in result.error, false);
});


test("PMS 0.5 rejects object and Symbol capability fields before coercion", () => {
  let invoked = 0;
  const objectId = validEvidence();
  objectId.manifest.requestedCapabilities[0].id = {
    toString() { invoked += 1; return "ui.panel.present"; }
  };
  assert.throws(() => createPackageAdmissionPreflight(objectId),
    error => error instanceof PackageAdmissionError && error.code === "CAPABILITY_DECLARATION_INVALID");
  assert.equal(invoked, 0);

  const symbolVersion = validEvidence();
  symbolVersion.manifest.requestedCapabilities[0].version = Symbol("version");
  assert.throws(() => createPackageAdmissionPreflight(symbolVersion),
    error => error instanceof PackageAdmissionError && error.code === "CAPABILITY_DECLARATION_INVALID");
});
