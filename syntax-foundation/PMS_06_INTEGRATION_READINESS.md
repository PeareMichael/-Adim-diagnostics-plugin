# PMS 0.6 integration readiness — preliminary review

**Assessment date:** 26 December 2026  
**Workstream:** SYNTAX Device 2, authorised repository only  
**Verdict:** **NOT READY — integration acceptance blocked**

## Scope and method

This preliminary review uses only Device 2 files in `PeareMichael/-Adim-diagnostics-plugin`, principally the pinned contract snapshot and the PMS source, tests and dependency manifest. It does not inspect or modify the separate `PeareMichael/Syntax` host repository. The contract snapshot identifies itself as unaccepted; no host behaviour is inferred from it.

## Readiness matrix

| Gate | Evidence in Device 2 | Verdict |
|---|---|---|
| Host contract acceptance | Snapshot has `owner_acceptance: false`. | Blocked |
| Package manifest semantics | Decoded evidence preflight validates selected manifest and inventory rules. Raw JSON duplicate-key and signed-byte canonicalisation are not implemented. | Partial |
| Archive parser | No pinned ZIP parser, central-directory validator or safe extractor in Device 2. | Blocked |
| Resource containment | Local preflight limits expanded payload to 16 MiB, with 5 MiB per file and 200 entries. Compressed size, compression ratio, archive metadata, links and pre-extraction enforcement are absent. | Partial |
| Publisher authenticity | Publisher statement shape and identity consistency are checked; signature bytes, trusted key source, revocation and key lifecycle are absent. | Blocked |
| Digest binding | Payload bytes are hashed against per-file manifest entries. Publisher statement manifest/inventory digest fields are not verified against canonical signed bytes. | Partial |
| Host staging and rollback | No verified host staging provider, atomic commit, crash recovery or rollback acknowledgement contract in Device 2. | Blocked |
| Permission and consent integration | PMS 0.4 is a read-only grant-snapshot review, not a consent UI or host permission enforcement mechanism. | Blocked |
| Runtime/lifecycle integration | PMS 0.3 tracks administrative state only; no runtime activation/termination is performed. | Blocked |
| Regression evidence | PMS 0.1–0.4 CI gates pass; PMS 0.5 decoded-evidence preflight passes its current tests. | Source-level only |

## Threat review

The current Device 2 preflight reduces risks in already-decoded evidence: malformed records, accessors, ordinary Proxy get-trap reads, sparse/extended arrays, unsafe paths, duplicate/case-colliding inventory entries, unknown capability declarations, payload inventory mismatches, file tampering and excessive declared expanded size. It also returns bounded errors without raw stack traces.

It does not mitigate archive parser vulnerabilities, ZIP bombs before extraction, symlink/hardlink escape, duplicate central-directory entries, malformed/duplicate-key JSON before parsing, publisher key compromise/revocation, signature replay, digest canonicalisation ambiguity, time-of-check/time-of-use races, staging corruption, crash recovery or rollback failure. Those controls require the missing parser, trust and host-owned staging boundaries.

## Required acceptance evidence

PMS 0.6 must remain blocked until all of the following are available and independently testable:

1. Explicit owner acceptance of a versioned SYNTAX host/package contract.
2. A pinned archive parser and hostile archive corpus with pre-extraction resource/path checks.
3. A defined signed-byte format, trusted publisher-key policy, Ed25519 verification and revocation/rotation tests.
4. Verified host staging/atomic commit/rollback APIs with injected failures and crash-recovery tests.
5. Host-enforced permission consent, runtime lifecycle and user-visible error handling.
6. End-to-end tests proving package identity, publisher identity, file inventory, permissions, activation and rollback remain bound to the same package version.
7. An independently reviewed threat model and traceable acceptance record.

## Decision

This is a preliminary **NOT READY** assessment, not a completed integration milestone. PMS 0.6 acceptance and any host integration must wait for the above dependencies. No separate host repository inspection/change, signing, archive extraction, staging, rollback, installation, publishing, merge or deployment was performed.
