"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ID = /^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9-]*){2,}$/;
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const SHA256 = /^[a-f0-9]{64}$/;

function fail(message) {
  throw new Error(message);
}

function validatePackage(root = path.resolve(__dirname, "..")) {
  const canonicalRoot = fs.realpathSync(root);
  const manifestPath = path.join(canonicalRoot, "manifest.json");
  const manifestStat = fs.lstatSync(manifestPath);
  if (manifestStat.isSymbolicLink() || !manifestStat.isFile()) fail("Manifest must be a regular non-symlink file");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  for (const field of [
    "manifestVersion", "id", "version", "name", "description", "publisher",
    "entry", "runtime", "apiCompatibility", "requestedCapabilities",
    "dependencies", "files", "dataSchemaVersion"
  ]) {
    if (!Object.prototype.hasOwnProperty.call(manifest, field)) fail("Missing manifest field: " + field);
  }

  if (manifest.manifestVersion !== 1) fail("Unsupported manifest version");
  if (typeof manifest.id !== "string" || !ID.test(manifest.id)) fail("Invalid plugin ID");
  if (typeof manifest.version !== "string" || !SEMVER.test(manifest.version)) fail("Invalid plugin semantic version");
  if (typeof manifest.name !== "string" || !manifest.name.trim() || manifest.name.length > 80) fail("Invalid plugin name");
  if (typeof manifest.description !== "string" || !manifest.description.trim() || manifest.description.length > 256) fail("Invalid plugin description");
  if (!manifest.publisher || typeof manifest.publisher.id !== "string"
      || !ID.test(manifest.publisher.id) || typeof manifest.publisher.displayName !== "string"
      || !manifest.publisher.displayName.trim()) fail("Invalid publisher identity");
  if (manifest.entry !== "plugin/main.js") fail("Unexpected entry point");
  if (!manifest.runtime || manifest.runtime.name !== "extenza-js"
      || manifest.runtime.apiVersion !== "1") fail("Unsupported runtime contract");
  if (!manifest.apiCompatibility
      || typeof manifest.apiCompatibility.minimum !== "string"
      || typeof manifest.apiCompatibility.maximumExclusive !== "string"
      || !SEMVER.test(manifest.apiCompatibility.minimum)
      || !SEMVER.test(manifest.apiCompatibility.maximumExclusive)) fail("Invalid API compatibility range");
  const minimum = manifest.apiCompatibility.minimum.split(".").map(Number);
  const maximum = manifest.apiCompatibility.maximumExclusive.split(".").map(Number);
  let rangeOrdered = false;
  for (let i = 0; i < 3; i++) {
    if (minimum[i] < maximum[i]) { rangeOrdered = true; break; }
    if (minimum[i] > maximum[i]) break;
  }
  if (!rangeOrdered) fail("API compatibility range must be increasing");
  if (!Array.isArray(manifest.dependencies) || manifest.dependencies.length !== 0) fail("Unexpected plugin dependencies");
  if (!Number.isSafeInteger(manifest.dataSchemaVersion) || manifest.dataSchemaVersion < 1) fail("Invalid data schema version");

  if (!Array.isArray(manifest.requestedCapabilities)
      || manifest.requestedCapabilities.length !== 1) fail("v0.1 must request exactly one approved capability");
  const capability = manifest.requestedCapabilities[0];
  if (!capability || capability.id !== "ui.panel.show" || capability.version !== 1
      || typeof capability.reason !== "string" || !capability.reason.trim()
      || capability.reason.length > 160) fail("Invalid or excessive capability request");

  if (!Array.isArray(manifest.files) || manifest.files.length < 1) fail("Manifest file inventory is empty");
  const seen = new Set();
  for (const item of manifest.files) {
    if (!item || typeof item.path !== "string" || item.path.includes("\\")
        || item.path.includes("\0") || item.path.startsWith("/")
        || item.path.split("/").some(part => !part || part === "." || part === "..")
        || !item.path.startsWith("plugin/") || seen.has(item.path.toLowerCase())) {
      fail("Unsafe or duplicate file path");
    }
    seen.add(item.path.toLowerCase());
    if (!Number.isSafeInteger(item.size) || item.size < 0
        || typeof item.sha256 !== "string" || !SHA256.test(item.sha256)) {
      fail("Invalid file inventory record: " + item.path);
    }
    const full = path.resolve(canonicalRoot, item.path);
    if (!full.startsWith(canonicalRoot + path.sep)) fail("File path escapes repository: " + item.path);
    let cursor = canonicalRoot;
    const segments = item.path.split("/");
    for (let i = 0; i < segments.length; i++) {
      cursor = path.join(cursor, segments[i]);
      const stat = fs.lstatSync(cursor);
      if (stat.isSymbolicLink()) fail("Symbolic links are not allowed in payload paths: " + item.path);
      if (i < segments.length - 1 && !stat.isDirectory()) fail("Payload parent is not a directory: " + item.path);
      if (i === segments.length - 1 && !stat.isFile()) fail("Payload must be a regular file: " + item.path);
    }
    const real = fs.realpathSync(full);
    if (!real.startsWith(canonicalRoot + path.sep)) fail("File resolves outside repository: " + item.path);
    const bytes = fs.readFileSync(real);
    const digest = crypto.createHash("sha256").update(bytes).digest("hex");
    if (bytes.length !== item.size || digest !== item.sha256) fail("Size/hash mismatch: " + item.path);
  }
  if (!seen.has(manifest.entry.toLowerCase())) fail("Entry point is missing from the manifest file inventory");
  console.log("Package validation passed: " + manifest.files.length
    + " regular payload files; metadata, compatibility, hashes and least-privilege capability inventory verified.");
  return { manifest, fileCount: manifest.files.length };
}

if (require.main === module) validatePackage();
module.exports = { validatePackage };
