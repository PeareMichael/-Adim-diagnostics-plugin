# Changelog

## 0.1.0 — Working Starter

- Replaced the sample navigation/storage demonstration with a minimal diagnostics starter.
- Added four baseline checks and normalized `pass`, `warn`, `fail`, and `skip` results.
- Limited requested permissions to `ui.panel.show` only.
- Added a privacy-conscious native panel report and graceful permission-denial handling.
- Added dependency-free Node.js automated tests and strict manifest integrity validation.
- Added GitHub Actions validation for source tests and manifest/payload checks.
- Hardened validation for metadata, API compatibility, file inventory, symlink/path traversal (including parent directories and the manifest itself), payload hashes and capability scope.
- Added regression tests for symlinked payload directories and symlinked manifests.
- Corrected the UI contract documentation and byte-accurate manifest inventory.
- Documented the direct GitHub Release asset installation workflow and the distinction between source archives and signed installable packages.

## Verification boundary

The 0.1.0 source milestone remains a starter, not a complete diagnostics suite. Automated validation does not establish device installation, publisher trust, or physical-device runtime success. No signed plugin package or public release is included.
