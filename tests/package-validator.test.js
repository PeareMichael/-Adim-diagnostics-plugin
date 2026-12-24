"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { validatePackage } = require("../scripts/validate-package");

function fixture() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "extenza-admin-diagnostics-"));
  fs.cpSync(path.resolve(__dirname, ".."), directory, {
    recursive: true,
    filter: source => !source.includes(path.sep + ".git" + path.sep)
      && !source.includes(path.sep + "node_modules" + path.sep)
  });
  return directory;
}

test("strict package validator accepts the checked-in starter", () => {
  const result = validatePackage(path.resolve(__dirname, ".."));
  assert.equal(result.manifest.entry, "plugin/main.js");
  assert.equal(result.fileCount, result.manifest.files.length);
});

test("strict package validator rejects path traversal", () => {
  const directory = fixture();
  try {
    const file = path.join(directory, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
    manifest.files[0].path = "../README.md";
    fs.writeFileSync(file, JSON.stringify(manifest, null, 2));
    assert.throws(() => validatePackage(directory), /Unsafe or duplicate file path/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("strict package validator requires the declared entry in the inventory", () => {
  const directory = fixture();
  try {
    const file = path.join(directory, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
    manifest.files = manifest.files.filter(item => item.path !== manifest.entry);
    fs.writeFileSync(file, JSON.stringify(manifest, null, 2));
    assert.throws(() => validatePackage(directory), /Entry point is missing/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("strict package validator rejects malformed publisher metadata", () => {
  const directory = fixture();
  try {
    const file = path.join(directory, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
    manifest.publisher.id = "not a valid publisher id";
    fs.writeFileSync(file, JSON.stringify(manifest, null, 2));
    assert.throws(() => validatePackage(directory), /Invalid publisher identity/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("strict package validator rejects a symlinked payload parent", () => {
  const directory = fixture();
  try {
    const payload = path.join(directory, "plugin");
    const moved = path.join(directory, "payload-real");
    fs.renameSync(payload, moved);
    fs.symlinkSync(moved, payload, "dir");
    assert.throws(() => validatePackage(directory), /Symbolic links are not allowed/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("strict package validator rejects a symlinked manifest", () => {
  const directory = fixture();
  try {
    const manifest = path.join(directory, "manifest.json");
    const moved = path.join(directory, "manifest-real.json");
    fs.renameSync(manifest, moved);
    fs.symlinkSync(moved, manifest);
    assert.throws(() => validatePackage(directory), /Manifest must be a regular non-symlink file/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
