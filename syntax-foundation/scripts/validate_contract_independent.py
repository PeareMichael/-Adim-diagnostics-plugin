#!/usr/bin/env python3
"""Independent Draft 2020-12 validation using python-jsonschema."""
import json
import hashlib
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "contract-snapshot"
FORMAT_CHECKER = FormatChecker()


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


snapshot_manifest = load_json(SNAPSHOT / "SNAPSHOT.json")
if snapshot_manifest["source_commit"] != "4daa91791995facc8a329270ec3be495f3f05bfe":
    raise AssertionError("Pinned host contract commit changed")
for item in snapshot_manifest["files"]:
    raw = (SNAPSHOT / item["path"]).read_bytes()
    git_blob = hashlib.sha1(b"blob " + str(len(raw)).encode("ascii") + bytes([0]) + raw).hexdigest()
    if git_blob != item["source_blob_sha"]:
        raise AssertionError(f"Pinned contract snapshot changed: {item['path']}")


def validator(path: Path):
    schema = load_json(path)
    if schema.get("$schema") != "https://json-schema.org/draft/2020-12/schema":
        raise AssertionError(f"Not a Draft 2020-12 schema: {path}")
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema, format_checker=FORMAT_CHECKER)


schemas = {
    "manifest": validator(SNAPSHOT / "schemas/plugin-manifest.schema.json"),
    "protocol": validator(SNAPSHOT / "schemas/plugin-protocol.schema.json"),
    "publisher": validator(SNAPSHOT / "schemas/publisher-statement.schema.json"),
    "catalogue": validator(SNAPSHOT / "schemas/plugin-capability-catalogue.schema.json"),
    "diagnostics": validator(ROOT / "schemas/diagnostics-result.schema.json"),
}

catalogue = load_json(SNAPSHOT / "contracts/plugin-capabilities.json")
schemas["catalogue"].validate(catalogue)


def semver_tuple(value):
    import re
    if not isinstance(value, str) or not re.fullmatch(r"(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)", value):
        return None
    return tuple(int(part) for part in value.split("."))


def semantic_manifest_errors(manifest):
    errors = []
    capability_ids = [item["id"] for item in manifest["requestedCapabilities"]]
    if len(set(capability_ids)) != len(capability_ids):
        errors.append("duplicate-capability-id")

    known = {(item["id"], item["version"]) for item in catalogue["capabilities"]}
    for item in manifest["requestedCapabilities"]:
        if (item["id"], item["version"]) not in known:
            errors.append("unknown-capability-version")

    minimum = semver_tuple(manifest["hostApi"]["minimum"])
    maximum = semver_tuple(manifest["hostApi"]["maximumExclusive"])
    if minimum is None or maximum is None or minimum >= maximum:
        errors.append("invalid-host-api-range")

    if not any(item["path"] == manifest["entry"] for item in manifest["files"]):
        errors.append("entry-not-in-inventory")
    return errors


valid_manifest = load_json(SNAPSHOT / "contracts/fixtures/manifest.valid-minimal.json")
if semantic_manifest_errors(valid_manifest):
    raise AssertionError("Valid manifest failed independent semantic validation")

semantic_cases = [
    ("manifest.invalid-duplicate-capability-id.json", "duplicate-capability-id"),
    ("manifest.invalid-api-range.json", "invalid-host-api-range"),
    ("manifest.invalid-entry-not-in-inventory.json", "entry-not-in-inventory"),
]
for fixture_name, expected_error in semantic_cases:
    fixture = load_json(SNAPSHOT / "contracts/fixtures" / fixture_name)
    schemas["manifest"].validate(fixture)
    errors = semantic_manifest_errors(fixture)
    if expected_error not in errors:
        raise AssertionError(f"Independent semantic check missed {expected_error}: {fixture_name}")

unknown_capability = dict(valid_manifest)
unknown_capability["requestedCapabilities"] = [
    dict(valid_manifest["requestedCapabilities"][0], version=999)
]
if "unknown-capability-version" not in semantic_manifest_errors(unknown_capability):
    raise AssertionError("Independent semantic check accepted an unknown capability version")

large_version_range = json.loads(json.dumps(valid_manifest))
large_version_range["hostApi"]["minimum"] = "9007199254740992.0.0"
large_version_range["hostApi"]["maximumExclusive"] = "9007199254740993.0.0"
if semantic_manifest_errors(large_version_range):
    raise AssertionError("Independent semver comparison lost precision for large components")

malformed_version_range = json.loads(json.dumps(valid_manifest))
malformed_version_range["hostApi"]["minimum"] = "01.0.0"
if "invalid-host-api-range" not in semantic_manifest_errors(malformed_version_range):
    raise AssertionError("Independent semantic check accepted a malformed version")

positive = [
    ("manifest", "manifest.valid-minimal.json"),
    ("protocol", "protocol.request-panel.json"),
    ("protocol", "protocol.request-storage-put.json"),
    ("protocol", "protocol.response-health-summary.json"),
    ("protocol", "protocol.error-permission-denied.json"),
    ("publisher", "publisher-statement.shape-only.json"),
]
for schema_name, fixture_name in positive:
    fixture = load_json(SNAPSHOT / "contracts/fixtures" / fixture_name)
    schemas[schema_name].validate(fixture)

negative = [
    ("manifest", "manifest.invalid-unknown-field.json"),
    ("protocol", "protocol.invalid-unknown-method.json"),
    ("publisher", "publisher-statement.invalid-non-utc.json"),
]
for schema_name, fixture_name in negative:
    fixture = load_json(SNAPSHOT / "contracts/fixtures" / fixture_name)
    errors = list(schemas[schema_name].iter_errors(fixture))
    if not errors:
        raise AssertionError(f"Negative fixture unexpectedly passed: {fixture_name}")

semantic = [
    "manifest.invalid-duplicate-capability-id.json",
    "manifest.invalid-api-range.json",
    "manifest.invalid-entry-not-in-inventory.json",
]
for fixture_name in semantic:
    fixture = load_json(SNAPSHOT / "contracts/fixtures" / fixture_name)
    schemas["manifest"].validate(fixture)

sample = {
    "schema": "syntax.diagnostics-result/0.1.0-draft",
    "checkedAt": "2026-12-25T00:00:00Z",
    "results": [{"id": "runtime.start", "status": "pass", "summary": "Ready", "details": []}],
    "counts": {"pass": 1, "warn": 0, "fail": 0, "skip": 0},
    "overallStatus": "pass",
}
schemas["diagnostics"].validate(sample)

print("Independent python-jsonschema Draft 2020-12 validation: 5/5 schemas passed")
print(f"Positive fixtures: {len(positive)}/{len(positive)} passed")
print(f"Negative schema fixtures: {len(negative)}/{len(negative)} rejected as expected")
print(f"Negative semantic fixtures: {len(semantic_cases)}/{len(semantic_cases)} rejected at expected semantic rule")
print("Positive semantic manifest and unknown-capability-version rejection: passed")
print("Diagnostics result sample: passed")
print("NOTE: schema validation only; no publisher trust, ZIP admission or host runtime is proven.")
