# Diagnostics branch reconciliation record

**Date:** 25 December 2026  
**Working branch:** `work/syntax-diagnostics-foundation-v0.1`  
**Base:** `syntax/validation-cross-review`  
**Policy:** Preserve all pre-existing branches and histories; no merge, reset, force-push or deletion.

## Inspected branch state

- `main` was the existing EXTENZA starter skeleton and retained the EXTENZA identity/runtime.
- `work/v0.1-diagnostics-starter` is a divergent EXTENZA starter implementation branch with Node tests, package validation and workflows. It remains untouched.
- `syntax/validation-cross-review` is eight commits ahead of `main`, with the cross-review document as its only changed file. It is a safe documentation-only base for the SYNTAX workstream.
- The starter branch is intentionally not merged because its manifest, runtime global, capability and release assumptions are EXTENZA-specific.

## Reconciliation decision

Create a new isolated SYNTAX work branch from `syntax/validation-cross-review`. Keep all existing branches intact. Place the prototype in `syntax-foundation/` so it cannot overwrite or masquerade as the EXTENZA plugin.

## Scope of this branch

Only source-level diagnostics foundation code, its own tests and documentation. No changes to EXTENZA files, workflows, identities, release assets or signing material. No merge to `main`, package signing or publishing.
