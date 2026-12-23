"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const required = ["manifestVersion", "id", "version", "name", "entry", "runtime", "apiCompatibility", "requestedCapabilities", "files"];
for (const field of required) if (!(field in manifest)) throw new Error("Missing manifest field: " + field);
if (manifest.manifestVersion !== 1) throw new Error("Unsupported manifest version");
if (manifest.entry !== "plugin/main.js") throw new Error("Unexpected entry point");
if (!Array.isArray(manifest.files) || manifest.files.length < 1) throw new Error("Manifest file inventory is empty");
const seen = new Set();
for (const item of manifest.files) {
  if (!item || typeof item.path !== "string" || item.path.startsWith("/") || item.path.includes("..") || seen.has(item.path)) throw new Error("Unsafe or duplicate file path");
  seen.add(item.path);
  const full = path.resolve(root, item.path);
  if (!full.startsWith(root + path.sep) || !fs.statSync(full).isFile()) throw new Error("Missing or unsafe file: " + item.path);
  const bytes = fs.readFileSync(full);
  const digest = crypto.createHash("sha256").update(bytes).digest("hex");
  if (bytes.length !== item.size || digest !== item.sha256) throw new Error("Size/hash mismatch: " + item.path);
}
if (manifest.requestedCapabilities.length !== 1 || manifest.requestedCapabilities[0].id !== "ui.panel.show") throw new Error("v0.1 must request only ui.panel.show");
console.log("Package validation passed: " + manifest.files.length + " declared payload files; least-privilege capability inventory verified.");
