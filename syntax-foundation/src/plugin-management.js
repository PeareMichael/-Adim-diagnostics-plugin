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

module.exports = {
  MANAGEMENT_SCHEMA,
  MAX_PLUGINS,
  MAX_CAPABILITIES,
  validateDescriptor,
  createPluginManagementRegistry
};
