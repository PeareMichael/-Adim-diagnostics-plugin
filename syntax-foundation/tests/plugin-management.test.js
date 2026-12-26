"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  MANAGEMENT_SCHEMA,
  createPluginManagementRegistry,
  validateDescriptor
} = require("../src/plugin-management");

function descriptor(overrides = {}) {
  return {
    schema: MANAGEMENT_SCHEMA,
    id: "org.syntax.sample-tools",
    name: "Sample Tools",
    version: "0.1.0",
    description: "A source-only sample plugin.",
    entryPoint: "plugin/main.js",
    requestedCapabilities: [{ id: "health.summary.read", version: 1 }],
    ...overrides
  };
}

test("PMS 0.1 validates and normalizes a SYNTAX plugin descriptor", () => {
  const normalized = validateDescriptor(descriptor({ name: "  Sample Tools  " }));
  assert.equal(normalized.name, "Sample Tools");
  assert.equal(normalized.schema, "syntax.plugin-management/0.1.0-draft");
  assert.deepEqual(normalized.requestedCapabilities, [{ id: "health.summary.read", version: 1 }]);
  assert.equal(Object.isFrozen(normalized), true);
  assert.equal(Object.isFrozen(normalized.requestedCapabilities), true);
});

test("PMS 0.1 registry catalogues, retrieves and lists immutable records", () => {
  const registry = createPluginManagementRegistry();
  const record = registry.register(descriptor());
  assert.equal(record.registrationState, "catalogued");
  assert.equal(registry.get(descriptor().id), record);
  assert.deepEqual(registry.list(), [record]);
  assert.equal(registry.size, 1);
  assert.equal(Object.isFrozen(record), true);
  assert.equal(Object.isFrozen(record.descriptor), true);
});

test("PMS 0.1 rejects duplicate plugin IDs without replacing the first record", () => {
  const registry = createPluginManagementRegistry();
  const first = registry.register(descriptor());
  assert.throws(() => registry.register(descriptor({ name: "Impostor" })), error => error.code === "PLUGIN_ID_CONFLICT");
  assert.equal(registry.get(first.descriptor.id), first);
  assert.equal(registry.size, 1);
});

test("PMS 0.1 rejects malformed descriptors, unsafe entry paths and unknown fields", () => {
  for (const input of [
    descriptor({ id: "Uppercase.ID" }),
    descriptor({ version: "01.0.0" }),
    descriptor({ entryPoint: "../outside.js" }),
    descriptor({ entryPoint: "/absolute.js" }),
    descriptor({ extra: true })
  ]) assert.throws(() => validateDescriptor(input), /Invalid SYNTAX plugin descriptor/);
});

test("PMS 0.1 rejects duplicate, malformed and excessive capability declarations", () => {
  assert.throws(() => validateDescriptor(descriptor({
    requestedCapabilities: [{ id: "health.summary.read", version: 1 }, { id: "health.summary.read", version: 1 }]
  })), /Invalid or duplicate requested capability/);
  assert.throws(() => validateDescriptor(descriptor({
    requestedCapabilities: [{ id: "bad capability", version: 1 }]
  })), /Invalid or duplicate requested capability/);
  assert.throws(() => validateDescriptor(descriptor({
    requestedCapabilities: Array.from({ length: 17 }, (_, i) => ({ id: "cap." + i, version: 1 }))
  })), /Invalid requested capabilities/);
});

test("PMS 0.1 rejects accessor-backed descriptors without invoking getters", () => {
  let invoked = 0;
  const input = descriptor();
  Object.defineProperty(input, "name", { enumerable: true, get() { invoked++; return "unsafe"; } });
  assert.throws(() => validateDescriptor(input), /Invalid SYNTAX plugin descriptor/);
  assert.equal(invoked, 0);
});

test("PMS 0.1 enforces registry capacity and validates configured bounds", () => {
  const registry = createPluginManagementRegistry({ maxPlugins: 1 });
  registry.register(descriptor());
  assert.throws(() => registry.register(descriptor({ id: "org.syntax.other" })), error => error.code === "REGISTRY_CAPACITY");
  assert.throws(() => createPluginManagementRegistry({ maxPlugins: 129 }), /maxPlugins/);
});


test("PMS 0.2 creates a stable read-only list and detail view model", () => {
  const { createPluginManagementViewModel, VIEW_SCHEMA } = require("../src/plugin-management");
  const registry = createPluginManagementRegistry();
  registry.register(descriptor({ id: "org.syntax.zeta", name: "Zeta Tools" }));
  registry.register(descriptor({ id: "org.syntax.alpha", name: "Alpha Tools", requestedCapabilities: [] }));
  const before = registry.list();
  const view = createPluginManagementViewModel(registry, { selectedId: "org.syntax.zeta" });
  assert.equal(view.schema, VIEW_SCHEMA);
  assert.equal(view.mode, "read-only");
  assert.deepEqual(view.items.map(item => item.id), ["org.syntax.alpha", "org.syntax.zeta"]);
  assert.deepEqual(view.summary, { total: 2, visible: 2 });
  assert.equal(view.selected.id, "org.syntax.zeta");
  assert.deepEqual(view.selected.requestedCapabilities, [{ id: "health.summary.read", version: 1, state: "requested-not-granted" }]);
  assert.deepEqual(view.actions, []);
  assert.equal(Object.isFrozen(view), true);
  assert.equal(Object.isFrozen(view.items), true);
  assert.deepEqual(registry.list(), before);
});

test("PMS 0.2 filters list presentation without changing catalogue state", () => {
  const { createPluginManagementViewModel } = require("../src/plugin-management");
  const registry = createPluginManagementRegistry();
  registry.register(descriptor());
  registry.register(descriptor({ id: "org.syntax.other", name: "Other Plugin", requestedCapabilities: [] }));
  const view = createPluginManagementViewModel(registry, { filter: "org.syntax.sample-tools" });
  assert.deepEqual(view.items.map(item => item.id), ["org.syntax.sample-tools"]);
  assert.deepEqual(view.summary, { total: 2, visible: 1 });
  assert.equal(view.selected, null);
  assert.equal(registry.size, 2);
});

test("PMS 0.2 handles missing selections and rejects unsafe view options", () => {
  const { createPluginManagementViewModel } = require("../src/plugin-management");
  const registry = createPluginManagementRegistry();
  registry.register(descriptor());
  assert.equal(createPluginManagementViewModel(registry, { selectedId: "missing" }).selected, null);
  assert.throws(() => createPluginManagementViewModel(registry, { filter: "x".repeat(121) }), /Invalid management view/);
  assert.throws(() => createPluginManagementViewModel(registry, { selectedId: 7 }), /Invalid management view/);
  const unsafe = {};
  Object.defineProperty(unsafe, "filter", { enumerable: true, get() { throw Error("getter"); } });
  assert.throws(() => createPluginManagementViewModel(registry, unsafe), /Invalid management view options/);
});


test("PMS 0.3 tracks lifecycle states without executing plugin code", () => {
  const { createPluginLifecycleManager } = require("../src/plugin-management");
  const registry = createPluginManagementRegistry();
  registry.register(descriptor());
  const manager = createPluginLifecycleManager(registry);
  assert.deepEqual(manager.get("org.syntax.sample-tools"), {
    id: "org.syntax.sample-tools", state: "catalogued", revision: 0,
    executionState: "not-managed-by-this-model"
  });
  const enabled = manager.enable("org.syntax.sample-tools");
  assert.equal(enabled.state, "enabled");
  assert.equal(enabled.revision, 1);
  assert.equal(enabled.executionState, "not-managed-by-this-model");
  assert.equal(manager.disable("org.syntax.sample-tools").state, "disabled");
  assert.equal(manager.enable("org.syntax.sample-tools").state, "enabled");
  assert.equal(registry.size, 1);
});

test("PMS 0.3 makes repeated enable and disable requests idempotent", () => {
  const { createPluginLifecycleManager } = require("../src/plugin-management");
  const registry = createPluginManagementRegistry();
  registry.register(descriptor());
  const manager = createPluginLifecycleManager(registry);
  assert.equal(manager.disable("org.syntax.sample-tools").revision, 0);
  const enabled = manager.enable("org.syntax.sample-tools");
  assert.equal(manager.enable("org.syntax.sample-tools"), enabled);
  const disabled = manager.disable("org.syntax.sample-tools");
  assert.equal(manager.disable("org.syntax.sample-tools"), disabled);
  assert.equal(disabled.revision, 2);
});

test("PMS 0.3 requires disable before uninstall and preserves terminal tombstones", () => {
  const { createPluginLifecycleManager } = require("../src/plugin-management");
  const registry = createPluginManagementRegistry();
  registry.register(descriptor());
  const manager = createPluginLifecycleManager(registry);
  manager.enable("org.syntax.sample-tools");
  assert.throws(() => manager.uninstall("org.syntax.sample-tools"), error => error.code === "LIFECYCLE_DISABLE_REQUIRED");
  manager.disable("org.syntax.sample-tools");
  const removed = manager.uninstall("org.syntax.sample-tools");
  assert.equal(removed.state, "uninstalled");
  assert.equal(manager.uninstall("org.syntax.sample-tools"), removed);
  assert.throws(() => manager.enable("org.syntax.sample-tools"), error => error.code === "LIFECYCLE_TRANSITION_INVALID");
});

test("PMS 0.3 rejects unknown plugin IDs and returns immutable sorted state snapshots", () => {
  const { createPluginLifecycleManager } = require("../src/plugin-management");
  const registry = createPluginManagementRegistry();
  registry.register(descriptor({ id: "org.syntax.zeta" }));
  registry.register(descriptor({ id: "org.syntax.alpha", requestedCapabilities: [] }));
  const manager = createPluginLifecycleManager(registry);
  assert.throws(() => manager.enable("missing"), error => error.code === "PLUGIN_NOT_FOUND");
  const list = manager.list();
  assert.deepEqual(list.map(item => item.id), ["org.syntax.alpha", "org.syntax.zeta"]);
  assert.equal(Object.isFrozen(list), true);
  assert.equal(Object.isFrozen(list[0]), true);
});


test("PMS 0.4 matches only exact host grant versions and flags unrequested grants", () => {
  const { createPermissionReviewModel, PERMISSION_REVIEW_SCHEMA } = require("../src/plugin-management");
  const input = descriptor({ requestedCapabilities: [
    { id: "health.summary.read", version: 1 },
    { id: "storage.private", version: 1 }
  ] });
  const review = createPermissionReviewModel(input, [
    { id: "health.summary.read", version: 1 },
    { id: "storage.private", version: 2 },
    { id: "network.fetch", version: 1 }
  ]);
  assert.equal(review.schema, PERMISSION_REVIEW_SCHEMA);
  assert.equal(review.mode, "read-only");
  assert.deepEqual(review.capabilities.map(item => item.state), ["granted", "version-mismatch"]);
  assert.deepEqual(review.unrequestedGrants, [{ id: "network.fetch", version: 1, state: "unrequested-grant" }]);
  assert.deepEqual(review.summary, { requested: 2, granted: 1, notGranted: 0, versionMismatch: 1, unrequested: 1 });
  assert.deepEqual(review.actions, []);
  assert.equal(Object.isFrozen(review), true);
  assert.equal(Object.isFrozen(review.capabilities[0]), true);
});

test("PMS 0.4 treats missing and revoked host grants as not granted", () => {
  const { createPermissionReviewModel } = require("../src/plugin-management");
  const input = descriptor();
  const granted = createPermissionReviewModel(input, [{ id: "health.summary.read", version: 1 }]);
  const revoked = createPermissionReviewModel(input, []);
  assert.equal(granted.capabilities[0].state, "granted");
  assert.equal(revoked.capabilities[0].state, "not-granted");
  assert.equal(revoked.summary.granted, 0);
});

test("PMS 0.4 rejects malformed, duplicate, excessive and accessor-backed host grants", () => {
  const { createPermissionReviewModel } = require("../src/plugin-management");
  const input = descriptor();
  assert.throws(() => createPermissionReviewModel(input, [{ id: "bad capability", version: 1 }]), /Invalid or duplicate requested capability/);
  assert.throws(() => createPermissionReviewModel(input, [
    { id: "health.summary.read", version: 1 }, { id: "health.summary.read", version: 1 }
  ]), /Invalid or duplicate requested capability/);
  assert.throws(() => createPermissionReviewModel(input, Array.from({ length: 17 }, (_, i) => ({ id: "cap." + i, version: 1 }))), /Invalid requested capabilities/);
  const hostile = {};
  Object.defineProperty(hostile, "id", { enumerable: true, get() { throw Error("getter"); } });
  Object.defineProperty(hostile, "version", { enumerable: true, value: 1 });
  assert.throws(() => createPermissionReviewModel(input, [hostile]), /Invalid or duplicate requested capability/);
});
