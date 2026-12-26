# Device 2 project identity and repository boundary

**Workstream:** SYNTAX Diagnostics Plugin Foundation (Device 2)  
**Status:** Active source-level prototype  
**Host contract:** `syntax.plugin-host 0.1.0-draft`

## Identity

The `syntax-foundation/` directory is the Device 2 SYNTAX workstream. It is not an EXTENZA plugin, does not use EXTENZA publisher identity, and must not inherit EXTENZA package metadata, capabilities, signing identity, runtime assumptions, or release instructions.

The repository also contains a separate EXTENZA Admin Diagnostics sample plugin. Its root-level `manifest.json`, `plugin/`, `docs/`, and root README describe that EXTENZA project. They are not the specification or implementation target for Device 2.

## Change boundary

For Device 2 work on branch `work/syntax-diagnostics-foundation-v0.1`:

- Keep implementation, tests, fixtures, schemas, and project documentation under `syntax-foundation/`.
- Treat root-level EXTENZA files and the EXTENZA `docs/SHARED_DIAGNOSTICS_DESIGN.md` as a separate project; do not silently change their identity or requirements.
- Do not copy EXTENZA plugin IDs, publisher keys, manifests, capability names, lifecycle rules, or signing/package workflows into SYNTAX.
- Use only the SYNTAX host contract snapshot and explicitly documented SYNTAX capability names.
- Keep the reusable diagnostics pattern portable, but require each host to provide its own adapter and permission broker.
- Do not move, delete, rename, merge, or repurpose either project's files or branches as part of routine Device 2 work.

## Evidence and claims

The SYNTAX foundation is currently a source-level prototype. Simulated transport tests do not establish a live SYNTAX browser runtime, Android isolation, authenticated host transport, production security, installability, or physical-device validation. Keep those gates explicit in all status reports.

## Future repository separation

A dedicated SYNTAX repository may be considered as a separately approved repository-structure change. Until then, the directory boundary above is the non-destructive separation rule. No repository migration or history rewrite is authorised by this document.
