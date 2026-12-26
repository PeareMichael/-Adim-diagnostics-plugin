# SYNTAX Plugin Management System (PMS) — staged implementation

**Workstream:** SYNTAX Device 2 only  
**Contract status:** Draft, source-level prototype  
**Current milestone:** PMS 0.4 — permission review and grant-state model

This roadmap applies only to `syntax-foundation/`. It does not adopt EXTENZA's manifest, package, publisher, permission, runtime or signing contracts. No host repository changes are implied.

## Stage gates

| Stage | Deliverable | Acceptance gate | Status |
|---|---|---|---|
| PMS 0.1 | Descriptor model, strict validation, bounded in-memory catalogue | Valid/invalid descriptors, identity collision, immutable records, limits and hostile-property regression tests | Implemented; CI run #151 passed |
| PMS 0.2 | Read-only management UI model | Stable list/detail view models; no assumed host UI API | Implemented; CI run #153 passed |
| PMS 0.3 | Enable/disable/uninstall lifecycle state machine | Explicit transitions, idempotency rules, teardown ordering and failure tests | Implemented as administrative state only; CI run #154 passed |
| PMS 0.4 | Permission review and grant-state model | Requested vs granted separation, version matching, revocation and least privilege tests | Implemented as read-only host snapshot review; CI run #155 passed |
| PMS 0.5 | Controlled installation and error handling | Staged admission pipeline, bounded archive contract, rollback semantics and hostile-input tests; no signing or install execution without separate approval | Blocked — verified archive-admission and host staging/rollback dependencies absent |
| PMS 0.6 | Integration readiness review | Host contract mapping, dependency audit, threat review, traceable acceptance checklist and explicit blockers | Blocked behind PMS 0.5 and verified host contract |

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

## PMS 0.5–0.6 dependency gate

PMS 0.5 is intentionally not implemented as a fake installer. Before controlled installation can be built safely, Device 2 needs a verified SYNTAX-owned package envelope and authenticated publisher/trust policy, a pinned and reviewed archive parser, explicit limits for entry count/expanded bytes/compression ratio/path traversal/symlinks/duplicate paths, and a verified host staging plus atomic rollback interface. None of those dependencies is established by the current source-only prototype. No archive is extracted, no package is installed and no signing is performed.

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
