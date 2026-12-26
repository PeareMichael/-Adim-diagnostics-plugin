"use strict";

const fs = require("node:fs");
const crypto = require("node:crypto");
const path = require("node:path");
const Ajv2020 = require("ajv/dist/2020");
const addFormats = require("ajv-formats");

const root = path.resolve(__dirname, "..");
const snapshot = path.join(root, "contract-snapshot");
const schemaPaths = {
  manifest: "schemas/plugin-manifest.schema.json",
  protocol: "schemas/plugin-protocol.schema.json",
  publisher: "schemas/publisher-statement.schema.json",
  catalogue: "schemas/plugin-capability-catalogue.schema.json",
  diagnostics: "diagnostics-result.schema.json"
};

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
function loadSchema(relativePath) {
  return readJson(relativePath === schemaPaths.diagnostics
    ? path.join(root, "schemas", relativePath)
    : path.join(snapshot, relativePath));
}
const snapshotManifest = readJson(path.join(snapshot, "SNAPSHOT.json"));
assert(snapshotManifest.source_commit === "4daa91791995facc8a329270ec3be495f3f05bfe",
  "Contract snapshot source commit changed");
for (const item of snapshotManifest.files) {
  const filePath = path.join(snapshot, item.path);
  const bytes = fs.readFileSync(filePath);
  const gitBlobSha = crypto.createHash("sha1")
    .update("blob " + bytes.length + String.fromCharCode(0))
    .update(bytes)
    .digest("hex");
  assert(gitBlobSha === item.source_blob_sha, "Pinned contract snapshot file changed: " + item.path);
}
function loadFixture(name) {
  return readJson(path.join(snapshot, "contracts/fixtures", name));
}
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function semverTuple(value) {
  if (typeof value !== "string" || !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.test(value)) return null;
  return value.split(".").map(BigInt);
}
function compareSemver(a, b) {
  for (let i = 0; i < 3; i += 1) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  return 0;
}
function semanticManifestErrors(manifest, catalogue) {
  const errors = [];
  const ids = manifest.requestedCapabilities.map(item => item.id);
  if (new Set(ids).size !== ids.length) errors.push("duplicate-capability-id");
  const known = new Map(catalogue.capabilities.map(item => [item.id + "@" + item.version, item]));
  for (const item of manifest.requestedCapabilities) {
    if (!known.has(item.id + "@" + item.version)) errors.push("unknown-capability-version");
  }
  const minimum = semverTuple(manifest.hostApi.minimum);
  const maximum = semverTuple(manifest.hostApi.maximumExclusive);
  if (!minimum || !maximum || compareSemver(minimum, maximum) >= 0) errors.push("invalid-host-api-range");
  if (!manifest.files.some(file => file.path === manifest.entry)) errors.push("entry-not-in-inventory");
  return errors;
}

const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: true });
addFormats(ajv);
const schemas = {};
for (const [name, relativePath] of Object.entries(schemaPaths)) {
  const schema = loadSchema(relativePath);
  assert(schema.$schema === "https://json-schema.org/draft/2020-12/schema", name + " schema is not Draft 2020-12");
  assert(ajv.validateSchema(schema), name + " schema failed meta-schema validation: " + JSON.stringify(ajv.errors));
  schemas[name] = ajv.compile(schema);
}

const catalogue = readJson(path.join(snapshot, "contracts/plugin-capabilities.json"));
assert(schemas.catalogue(catalogue), "Capability catalogue fixture failed: " + JSON.stringify(schemas.catalogue.errors));
const capabilityMethods = new Map();
for (const capability of catalogue.capabilities) {
  for (const method of capability.methods) {
    assert(!capabilityMethods.has(method), "Method is mapped to multiple capabilities: " + method);
    capabilityMethods.set(method, capability.id);
  }
}
const protocolMethods = schemas.protocol.schema
  ? schemas.protocol.schema.$defs.request.properties.method.enum
  : null;
assert(Array.isArray(protocolMethods), "Protocol method allowlist missing");
assert(JSON.stringify([...protocolMethods].sort()) === JSON.stringify([...capabilityMethods.keys()].sort()),
  "Protocol method allowlist and capability catalogue methods differ");
const expectedCapabilityMap = {
  "ui.panel.present": ["ui.panel.present"],
  "storage.private": ["storage.get", "storage.put", "storage.delete"],
  "health.summary.read": ["health.summary.read"]
};
for (const capability of catalogue.capabilities) {
  assert(JSON.stringify([...capability.methods].sort()) === JSON.stringify([...expectedCapabilityMap[capability.id]].sort()),
    "Unexpected method mapping for capability " + capability.id);
  assert(capability.defaultGrant === false, "Draft capabilities must never be pre-granted");
}

const positive = [
  ["manifest", "manifest.valid-minimal.json"],
  ["protocol", "protocol.request-panel.json"],
  ["protocol", "protocol.request-storage-put.json"],
  ["protocol", "protocol.response-health-summary.json"],
  ["protocol", "protocol.error-permission-denied.json"],
  ["publisher", "publisher-statement.shape-only.json"]
];
for (const [schemaName, fixtureName] of positive) {
  const fixture = loadFixture(fixtureName);
  assert(schemas[schemaName](fixture), "Expected positive fixture to pass: " + fixtureName + " " + JSON.stringify(schemas[schemaName].errors));
}
const negative = [
  ["manifest", "manifest.invalid-unknown-field.json"],
  ["protocol", "protocol.invalid-unknown-method.json"],
  ["publisher", "publisher-statement.invalid-non-utc.json"]
];
for (const [schemaName, fixtureName] of negative) {
  const fixture = loadFixture(fixtureName);
  assert(!schemas[schemaName](fixture), "Expected negative schema fixture to fail: " + fixtureName);
}
const semanticCases = [
  ["manifest.invalid-duplicate-capability-id.json", "duplicate-capability-id"],
  ["manifest.invalid-api-range.json", "invalid-host-api-range"],
  ["manifest.invalid-entry-not-in-inventory.json", "entry-not-in-inventory"]
];
for (const [fixtureName, expectedError] of semanticCases) {
  const fixture = loadFixture(fixtureName);
  assert(schemas.manifest(fixture), "Semantic fixture must pass structural schema first: " + fixtureName);
  assert(semanticManifestErrors(fixture, catalogue).includes(expectedError),
    "Semantic fixture did not fail at expected rule: " + fixtureName);
}

const validSemanticManifest = loadFixture("manifest.valid-minimal.json");
assert(semanticManifestErrors(validSemanticManifest, catalogue).length === 0,
  "Valid manifest must pass all semantic checks");
const largeVersionRange = JSON.parse(JSON.stringify(validSemanticManifest));
largeVersionRange.hostApi.minimum = "9007199254740992.0.0";
largeVersionRange.hostApi.maximumExclusive = "9007199254740993.0.0";
assert(semanticManifestErrors(largeVersionRange, catalogue).length === 0,
  "Large semver components must be compared without numeric precision loss");
const malformedVersionRange = JSON.parse(JSON.stringify(validSemanticManifest));
malformedVersionRange.hostApi.minimum = "01.0.0";
assert(semanticManifestErrors(malformedVersionRange, catalogue).includes("invalid-host-api-range"),
  "Malformed semantic versions must be rejected");

const sampleReport = {
  schema: "syntax.diagnostics-result/0.1.0-draft",
  checkedAt: "2026-12-25T00:00:00Z",
  results: [{ id: "runtime.start", status: "pass", summary: "Ready", details: [] }],
  counts: { pass: 1, warn: 0, fail: 0, skip: 0 },
  overallStatus: "pass"
};
assert(schemas.diagnostics(sampleReport), "Sample diagnostics result failed its schema: " + JSON.stringify(schemas.diagnostics.errors));

process.stdout.write([
  "Draft 2020-12 schema meta-validation: 5/5 passed",
  "Capability catalogue and protocol mapping: passed",
  "Positive fixtures: " + positive.length + "/" + positive.length + " passed",
  "Negative schema fixtures: " + negative.length + "/" + negative.length + " rejected as expected",
  "Negative semantic fixtures: " + semanticCases.length + "/" + semanticCases.length + " rejected at semantic layer",
  "Diagnostics result sample: passed",
  "NOTE: schema/fixture validation only; no publisher trust, ZIP admission or host runtime is proven."
].join(String.fromCharCode(10)) + String.fromCharCode(10));
