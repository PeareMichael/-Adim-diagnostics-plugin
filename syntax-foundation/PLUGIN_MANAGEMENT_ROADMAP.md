# SYNTAX Plugin Management System (PMS) — staged implementation

**Workstream:** SYNTAX Device 2 only  
**Contract status:** Draft, source-level prototype  
**Current milestone:** PMS 0.5 — bounded package evidence preflight and safe error reporting (partial; integration blocked)

This roadmap applies only to `syntax-foundation/`. It does not adopt EXTENZA's manifest, package, publisher, permission, runtime or signing contracts. No host repository changes are implied.

## Stage gates

| Stage | Deliverable | Acceptance gate | Status |
|---|---|---|---|
| PMS 0.1 | Descriptor model, strict validation, bounded in-memory catalogue | Valid/invalid descriptors, identity collision, immutable records, limits and hostile-property regression tests | Implemented; CI run #151 passed |
| PMS 0.2 | Read-only management UI model | Stable list/detail view models; no assumed host UI API | Implemented; CI run #153 passed |
| PMS 0.3 | Enable/disable/uninstall lifecycle state machine | Explicit transitions, idempotency rules, teardown ordering and failure tests | Implemented as administrative state only; CI run #154 passed |
| PMS 0.4 | Permission review and grant-state model | Requested vs granted separation, version matching, revocation and least privilege tests | Implemented as read-only host snapshot review; CI run #155 passed |
| PMS 0.5 | Controlled installation and error handling | Bounded manifest/payload preflight, deterministic error taxonomy and hostile-input tests; archive parser, trust and staging gates remain external | Partial: local evidence preflight implemented; archive/trust/staging blockers remain |
| PMS 0.6 | Integration readiness review | Host contract mapping, dependency audit, threat review, traceable acceptance checklist and explicit blockers | Preliminary review recorded: NOT READY; formal acceptance blocked by PMS 0.5 and unaccepted host contract |

## PMS 0.1 — foundation and data models

The first draft defines `syntax.plugin-management/0.1.0-draft` descriptors with a plugin ID, display name, semantic version, description, relative entry-point path and requested capability declarations. Validation rejects unknown fields, malformed identifiers/versions, unsafe paths, duplicate capabilities, accessor-backed values and excessive capability lists.

The in-memory registry is deliberately metadata-only: it catalogues immutable descriptors, rejects identity collisions and enforces a bounded record count. It does not install, execute, enable, disable, uninstall, grant permissions, authenticate publishers or persist data.


## PMS 0.2 — read-only management view model

The view-model projection exposes a deterministic, ID-sorted catalogue list, bounded text filtering, an optional selected-plugin detail record and summary counts. The projection is immutable and has an explicit `mode: "read-only"` plus an empty `actions` list. Requested capabilities are labelled `requested-not-granted`; the view never implies that a declaration is permission or authority.

This is a presentation data contract only. It does not render components, assume a host UI API, mutate catalogue records, enable/disable/uninstall plugins, grant permissions, call host services or execute plugin code.


## PMS 0.3 — administrative lifecycle state model

The lifecycle manager tracks `catalogued`, `enabled`, `disabled` and terminal `uninstalled` states in memory. Repeated enable/disable/uninstall requests are idempotent. An enabled record must be disabled before it can be marked uninstalled; uninstalled records cannot be re-enabled.

This is an administrative state model only. Every record explicitly reports `executionState: "not-managed-by-this-model"`. No plugin runtime is started or stopped, no data is deleted, and no host teardown callback is called. A future runtime adapter must supply and verify those operations separately.


## PMS 0.4 — permission review and grant-state model

The read-only permission review compares a validated plugin's requested capability IDs/versions against a host-provided grant snapshot. Only an exact ID and version match is reported as granted. Missing grants, version mismatches and grants not requested by the plugin are reported separately; a later snapshot without a previously present grant reflects revocation.

This model cannot grant or revoke host permissions. It accepts a snapshot as input, exposes no permission actions and never treats the plugin's requested declarations as authority. The actual SYNTAX host broker remains the sole authority for enforcing grants.

## PMS 0.5 — bounded package evidence preflight (partial)

`src/package-admission.js` validates the pinned draft SYNTAX manifest and publisher-statement shapes, host API range, known capability declarations, canonical inventory paths, entry-point membership, exact payload inventory, per-file and aggregate expanded-byte ceilings, and SHA-256 digests of caller-supplied file bytes. It returns a deliberately non-authorising `preflight-incomplete` report with an explicit list of checks that remain unverified. `inspectPackageAdmission` provides a safe caller-facing wrapper: typed validation failures become stable, bounded error records without stack traces or raw input values; unexpected inspection errors are reduced to a generic internal error.

The function accepts already-decoded manifest/publisher objects and payload file buffers. It is not an archive parser and does not establish that these bytes came from a valid ZIP. It does not verify raw JSON duplicate keys, raw manifest or inventory digest binding, publisher signatures, publisher key trust/revocation, compressed archive size/ratio, archive links, extraction containment, private staging, rollback, user consent or runtime admission. No package is extracted, installed, enabled, executed or persisted. All admission reports have an empty action list.

The local limits are 200 files, 5 MiB per file and 16 MiB aggregate expanded payload. Sixteen regression tests cover valid evidence, tampering, inventory/path collisions, capability and host API validation, publisher metadata, byte limits, hostile accessors/Proxies and safe error wrapping. They are conservative Device 2 preflight bounds, not a replacement for the host's independently enforced package limits.

## PMS 0.5–0.6 dependency audit and readiness review

See [PMS_05_DEPENDENCY_AUDIT.md](PMS_05_DEPENDENCY_AUDIT.md) for the repository evidence and [PMS_06_INTEGRATION_READINESS.md](PMS_06_INTEGRATION_READINESS.md) for the preliminary NOT READY assessment. The assessment is not host integration acceptance.

## PMS 0.5–0.6 dependency gate

PMS 0.5 is intentionally not implemented as a fake installer. Before controlled installation can be built safely, Device 2 needs a verified SYNTAX-owned package envelope and authenticated publisher/trust policy, a pinned and reviewed archive parser, explicit limits for entry count/expanded bytes/compression ratio/path traversal/symlinks/duplicate paths, and a verified host staging plus atomic rollback interface. The local evidence preflight now covers the checks above that can be verified from decoded inputs, but the parser, cryptographic trust and host staging dependencies remain unavailable in this repository's authorised scope. No archive is extracted, no package is installed and no signing is performed.

PMS 0.6 depends on the 0.5 admission contract and a verified SYNTAX host API. It cannot be declared integration-ready while those dependencies are absent. The separate host repository remains out of scope for this Device 2 workstream.

## Cross-stage security invariants

- SYNTAX plugin identity is independent from EXTENZA identity and metadata.
- A requested capability is not a grant. Only a future authenticated SYNTAX host broker can provide authority.
- Metadata and catalogue records are untrusted input and must be bounded and validated.
- No plugin code is loaded or executed by the management catalogue.
- No archive extraction, signing, publication, deployment or host-repository change is part of PMS 0.1.
- Each later stage must preserve backward compatibility or introduce an explicitly versioned draft contract.

## Progress accounting

A stage is complete only when its source, tests, documentation and CI evidence meet its acceptance gate. A design note alone does not count as implementation. The current percentage is therefore reported separately for implementation and integration readiness.
