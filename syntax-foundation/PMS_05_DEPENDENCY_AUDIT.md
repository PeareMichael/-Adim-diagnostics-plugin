# PMS 0.5 dependency audit — 26 December 2026

## Decision

**PMS 0.5 is partially implemented; real package admission remains blocked.** Device 2 now has a bounded decoded-evidence preflight and a safe caller-facing error wrapper. A successful result is explicitly `preflight-incomplete`, has no actions and does not authorise installation.

## Evidence within the authorised repository

| Dependency | Exact Device 2 evidence | Finding |
|---|---|---|
| Accepted host contract | `contract-snapshot/SNAPSHOT.json` sets `owner_acceptance: false` and describes a validation-only browser-owned snapshot, not an accepted contract or proof of trust/runtime. | Not an accepted integration contract. |
| Manifest contract | `contract-snapshot/schemas/plugin-manifest.schema.json` says schema validation is structural only; semantic and archive checks are external requirements. | Schema validation alone cannot establish archive safety. |
| Publisher trust | `contract-snapshot/schemas/publisher-statement.schema.json` explicitly says schema validity does not establish trust or signature validity. The sample fixture key is `test-fixture-key-not-real`; the schema contains no signature bytes or trusted public-key material. | No trust root, signature verification profile, key rotation or revocation policy. |
| Archive parser | `syntax-foundation/package.json` pins Ajv and ajv-formats; the Device 2 source/dependency tree contains no ZIP parser or bounded archive inspector. | No verified archive central-directory parser or safe extraction implementation. |
| Host staging/rollback | Device 2 source tree contains no host-owned private staging, atomic commit or rollback provider/API. | Cannot stage, install or claim rollback. |

The snapshot is validation material only. Its schemas and fixtures must not be promoted to accepted host behaviour.

## Implemented safe subset

`src/package-admission.js` accepts already-decoded manifest/publisher records and caller-supplied payload buffers. It validates manifest semantics, capability IDs/versions against the pinned draft catalogue, canonical `plugin/` paths, duplicate/case-collision rejection, entry-point membership, exact payload inventory, per-file/aggregate expanded-byte ceilings and SHA-256 digests of the supplied payload bytes. Record and array inputs are copied from own data descriptors; payload buffers are copied using typed-array intrinsics. `inspectPackageAdmission` returns a bounded typed error result without exposing stack traces or arbitrary input values.

The result is still only `preflight-incomplete`. The code does not parse ZIP bytes, prove where payload buffers came from, validate raw JSON duplicate keys, bind publisher-statement digests to canonical manifest/inventory bytes, verify Ed25519 signatures, authenticate publisher keys, extract files, stage packages, roll back, install, persist or execute code.

Local bounds are 200 files, 5 MiB per file and 16 MiB aggregate expanded payload. These are Device 2 preflight limits, not host-enforced compressed-size, decompression-ratio or resource limits.

## Remaining dependencies before real PMS 0.5

1. An accepted/versioned package envelope and exact signed-byte/canonicalisation rules.
2. An authenticated publisher trust policy: trusted key distribution, identity binding, key rotation, revocation, expiry/replay policy and a verifiable signature payload.
3. A pinned/reviewed archive parser with pre-extraction compressed/expanded byte, entry-count, per-file, compression-ratio, path-depth, duplicate/case-collision, traversal, symlink/hardlink, encryption and unsupported-feature checks.
4. Host-owned private staging, atomic commit, crash recovery and explicit rollback acknowledgement with failure-injection tests.
5. A host-approved lifecycle/consent contract joining catalogue, permission review, staging and activation.

No dependency is considered available merely because a draft schema or fixture exists.

## Verification

- Initial preflight: [CI #157](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977050399), 87/87 tests passed.
- Safe error wrapper: [CI #161](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977398068), 93/93 tests passed.
- Typed-array payload-copy hardening: [CI #160](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977329041), 91/91 tests passed.
- Capability type validation correction: [CI #165](https://github.com/PeareMichael/-Adim-diagnostics-plugin/actions/runs/51977748788), 94/94 tests passed; Ajv and independent Python Draft 2020-12 schema/fixture validation passed.

## Scope

All Device 2 changes remain under `syntax-foundation/`. The separate SYNTAX host repository was not inspected or changed; EXTENZA assets were not changed. No signing, ZIP extraction, staging, rollback, installation, publishing, merge or deployment was performed.
