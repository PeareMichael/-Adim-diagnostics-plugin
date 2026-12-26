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
