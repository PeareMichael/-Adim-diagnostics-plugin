"use strict";

const MANAGEMENT_SCHEMA = "syntax.plugin-management/0.1.0-draft";
const MAX_PLUGINS = 128;
const MAX_CAPABILITIES = 16;
const ID = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
const SEMVER = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const ENTRY = /^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[A-Za-z0-9._/-]{1,160}$/;
const CAPABILITY = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;

function ownDataRecord(value, allowedKeys) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return false;
    const keys = Reflect.ownKeys(value);
    if (keys.some(key => typeof key !== "string" || !allowedKeys.includes(key))) return false;
    return keys.every(key => {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      return Boolean(descriptor && descriptor.enumerable && Object.hasOwn(descriptor, "value"));
    });
  } catch (_) {
    return false;
  }
}

function copyCapabilities(value) {
  if (!Array.isArray(value) || value.length > MAX_CAPABILITIES) throw new TypeError("Invalid requested capabilities.");
  const keys = Reflect.ownKeys(value);
  if (Object.getPrototypeOf(value) !== Array.prototype || keys.length !== value.length + 1 ||
      keys.some(key => typeof key === "symbol" || (key !== "length" && !/^(0|[1-9][0-9]*)$/.test(key)))) {
    throw new TypeError("Requested capabilities must be a dense ordinary array.");
  }
  const seen = new Set();
  const result = [];
  for (let i = 0; i < value.length; i++) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(i));
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError("Requested capabilities must contain data values only.");
    }
    const item = descriptor.value;
    if (!ownDataRecord(item, ["id", "version"]) ||
        Object.keys(item).length !== 2 ||
        typeof item.id !== "string" || !CAPABILITY.test(item.id) ||
        !Number.isSafeInteger(item.version) || item.version < 1 ||
        seen.has(item.id)) {
      throw new TypeError("Invalid or duplicate requested capability.");
    }
    seen.add(item.id);
    result.push(Object.freeze({ id: item.id, version: item.version }));
  }
  return Object.freeze(result);
}

function validateDescriptor(input) {
  const fields = ["schema", "id", "name", "version", "description", "entryPoint", "requestedCapabilities"];
  if (!ownDataRecord(input, fields) || Object.keys(input).length !== fields.length ||
      input.schema !== MANAGEMENT_SCHEMA ||
      typeof input.id !== "string" || input.id.length > 96 || !ID.test(input.id) ||
      typeof input.name !== "string" || input.name.trim().length < 1 || input.name.length > 80 ||
      typeof input.version !== "string" || !SEMVER.test(input.version) ||
      typeof input.description !== "string" || input.description.length > 240 ||
      typeof input.entryPoint !== "string" || !ENTRY.test(input.entryPoint) ||
      input.entryPoint.split("/").some(part => part === "" || part === ".")) {
    throw new TypeError("Invalid SYNTAX plugin descriptor.");
  }
  return Object.freeze({
    schema: MANAGEMENT_SCHEMA,
    id: input.id,
    name: input.name.trim(),
    version: input.version,
    description: input.description,
    entryPoint: input.entryPoint,
    requestedCapabilities: copyCapabilities(input.requestedCapabilities)
  });
}

function createPluginManagementRegistry(options = {}) {
  const maxPlugins = options.maxPlugins === undefined ? MAX_PLUGINS : options.maxPlugins;
  if (!Number.isSafeInteger(maxPlugins) || maxPlugins < 1 || maxPlugins > MAX_PLUGINS) {
    throw new RangeError("maxPlugins must be between 1 and " + MAX_PLUGINS + ".");
  }
  const records = new Map();

  function register(descriptor) {
    const normalized = validateDescriptor(descriptor);
    if (records.has(normalized.id)) {
      const error = new Error("Plugin ID is already registered.");
      error.code = "PLUGIN_ID_CONFLICT";
      throw error;
    }
    if (records.size >= maxPlugins) {
      const error = new Error("Plugin registry capacity reached.");
      error.code = "REGISTRY_CAPACITY";
      throw error;
    }
    const record = Object.freeze({ descriptor: normalized, registrationState: "catalogued" });
    records.set(normalized.id, record);
    return record;
  }

  function get(id) {
    if (typeof id !== "string") throw new TypeError("Plugin ID must be a string.");
    return records.get(id) || null;
  }

  function list() {
    return Object.freeze(Array.from(records.values()));
  }

  return Object.freeze({
    register,
    get,
    list,
    get size() { return records.size; },
    get maxPlugins() { return maxPlugins; }
  });
}



// PMS 0.2: pure presentation projection. This never mutates the registry or invokes host UI APIs.
const VIEW_SCHEMA = "syntax.plugin-management-view/0.2.0-draft";
const MAX_FILTER_LENGTH = 120;

function createPluginManagementViewModel(registry, options = {}) {
  if (!registry || typeof registry.list !== "function") throw new TypeError("A read-only plugin registry is required.");
  if (!ownDataRecord(options, ["filter", "selectedId"])) throw new TypeError("Invalid management view options.");
  const filter = options.filter === undefined ? "" : options.filter;
  const selectedId = options.selectedId === undefined ? null : options.selectedId;
  if (typeof filter !== "string" || filter.length > MAX_FILTER_LENGTH ||
      (selectedId !== null && (typeof selectedId !== "string" || selectedId.length > 96))) {
    throw new TypeError("Invalid management view filter or selection.");
  }
  const records = registry.list();
  if (!Array.isArray(records)) throw new TypeError("Registry list must return an array.");
  const normalizedFilter = filter.trim().toLowerCase();
  const allItems = records.map(record => {
    if (!record || !record.descriptor || record.registrationState !== "catalogued") {
      throw new TypeError("Registry contains an invalid catalogue record.");
    }
    const descriptor = record.descriptor;
    return Object.freeze({
      id: descriptor.id, name: descriptor.name, version: descriptor.version,
      description: descriptor.description, registrationState: "catalogued",
      requestedCapabilityCount: descriptor.requestedCapabilities.length
    });
  }).sort((a, b) => a.id.localeCompare(b.id));
  const items = allItems.filter(item => !normalizedFilter ||
    [item.id, item.name, item.version, item.description].some(value => value.toLowerCase().includes(normalizedFilter)));
  const selectedSummary = selectedId === null ? null : items.find(item => item.id === selectedId) || null;
  const selectedRecord = selectedSummary ? records.find(record => record.descriptor.id === selectedId) : null;
  const detail = selectedRecord ? Object.freeze({
    id: selectedRecord.descriptor.id, name: selectedRecord.descriptor.name,
    version: selectedRecord.descriptor.version, description: selectedRecord.descriptor.description,
    entryPoint: selectedRecord.descriptor.entryPoint, registrationState: "catalogued",
    requestedCapabilities: Object.freeze(selectedRecord.descriptor.requestedCapabilities.map(capability =>
      Object.freeze({ id: capability.id, version: capability.version, state: "requested-not-granted" })))
  }) : null;
  return Object.freeze({
    schema: VIEW_SCHEMA, mode: "read-only",
    summary: Object.freeze({ total: allItems.length, visible: items.length }),
    filter, items: Object.freeze(items), selected: detail, actions: Object.freeze([])
  });
}



// PMS 0.3: administrative lifecycle state only; no runtime activation or teardown is performed.
const LIFECYCLE_STATES = Object.freeze(["catalogued", "enabled", "disabled", "uninstalled"]);

function createPluginLifecycleManager(registry) {
  if (!registry || typeof registry.get !== "function" || typeof registry.list !== "function") {
    throw new TypeError("A plugin registry is required.");
  }
  const states = new Map();
  for (const record of registry.list()) {
    states.set(record.descriptor.id, Object.freeze({
      id: record.descriptor.id,
      state: "catalogued",
      revision: 0,
      executionState: "not-managed-by-this-model"
    }));
  }

  function requireState(id) {
    if (typeof id !== "string") throw new TypeError("Plugin ID must be a string.");
    const current = states.get(id);
    if (!current) {
      const error = new Error("Plugin is not present in the catalogue.");
      error.code = "PLUGIN_NOT_FOUND";
      throw error;
    }
    return current;
  }

  function transition(id, nextState) {
    const current = requireState(id);
    if (current.state === nextState) return current;
    const allowed = {
      catalogued: ["enabled", "disabled", "uninstalled"],
      enabled: ["disabled"],
      disabled: ["enabled", "uninstalled"],
      uninstalled: []
    };
    if (!allowed[current.state].includes(nextState)) {
      const error = new Error(current.state === "enabled" && nextState === "uninstalled"
        ? "Disable the plugin before marking it uninstalled."
        : "Lifecycle transition is not allowed.");
      error.code = current.state === "enabled" && nextState === "uninstalled"
        ? "LIFECYCLE_DISABLE_REQUIRED" : "LIFECYCLE_TRANSITION_INVALID";
      throw error;
    }
    const updated = Object.freeze({
      id,
      state: nextState,
      revision: current.revision + 1,
      executionState: "not-managed-by-this-model"
    });
    states.set(id, updated);
    return updated;
  }

  function enable(id) { return transition(id, "enabled"); }
  function disable(id) {
    const current = requireState(id);
    if (current.state === "catalogued" || current.state === "disabled") return current;
    return transition(id, "disabled");
  }
  function uninstall(id) { return transition(id, "uninstalled"); }
  function get(id) { return states.get(id) || null; }
  function list() {
    return Object.freeze(Array.from(states.values()).sort((a, b) => a.id.localeCompare(b.id)));
  }

  return Object.freeze({ get, list, enable, disable, uninstall });
}



// PMS 0.4: compare requested declarations with an authoritative, read-only host grant snapshot.
const PERMISSION_REVIEW_SCHEMA = "syntax.plugin-permission-review/0.4.0-draft";

function createPermissionReviewModel(pluginDescriptor, hostGrantSnapshot = []) {
  const descriptor = validateDescriptor(pluginDescriptor);
  const grants = copyCapabilities(hostGrantSnapshot);
  const requested = descriptor.requestedCapabilities;
  const grantedIds = new Set(grants.map(grant => grant.id));
  const requestedIds = new Set(requested.map(capability => capability.id));
  const capabilities = requested.map(capability => {
    const exact = grants.find(grant => grant.id === capability.id && grant.version === capability.version);
    const otherVersion = grants.find(grant => grant.id === capability.id);
    return Object.freeze({
      id: capability.id,
      requestedVersion: capability.version,
      grantedVersion: otherVersion ? otherVersion.version : null,
      state: exact ? "granted" : (otherVersion ? "version-mismatch" : "not-granted")
    });
  });
  const unrequestedGrants = grants.filter(grant => !requestedIds.has(grant.id)).map(grant =>
    Object.freeze({ id: grant.id, version: grant.version, state: "unrequested-grant" }));
  const granted = capabilities.filter(item => item.state === "granted").length;
  const mismatched = capabilities.filter(item => item.state === "version-mismatch").length;
  return Object.freeze({
    schema: PERMISSION_REVIEW_SCHEMA,
    mode: "read-only",
    pluginId: descriptor.id,
    grantSource: "host-provided-snapshot",
    capabilities: Object.freeze(capabilities),
    unrequestedGrants: Object.freeze(unrequestedGrants),
    summary: Object.freeze({
      requested: capabilities.length,
      granted,
      notGranted: capabilities.length - granted - mismatched,
      versionMismatch: mismatched,
      unrequested: unrequestedGrants.length
    }),
    actions: Object.freeze([])
  });
}

module.exports = {
  MANAGEMENT_SCHEMA,
  MAX_PLUGINS,
  MAX_CAPABILITIES,
  validateDescriptor,
  createPluginManagementRegistry,
  VIEW_SCHEMA,
  MAX_FILTER_LENGTH,
  createPluginManagementViewModel,
  LIFECYCLE_STATES,
  createPluginLifecycleManager,
  PERMISSION_REVIEW_SCHEMA,
  createPermissionReviewModel
};
