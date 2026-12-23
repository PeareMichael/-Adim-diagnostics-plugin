# EXTENZA Shared Diagnostics Foundation

**Status:** Approved design for the Admin Diagnostics plugin. The reusable engine and plugin-specific checks are not yet implemented or validated.

## Purpose

Admin Diagnostics is the reference implementation for a small, reusable diagnostics foundation used by future EXTENZA plugins. The goal is to make diagnostics consistent, reduce repeated engineering, and make compatibility problems easier to identify without forcing every plugin to install or depend on the full Admin Diagnostics plugin.

## Architecture

### 1. Shared diagnostics core

Each plugin uses the same small diagnostics contract and runner.

A check definition contains:

- `id`: stable, plugin-scoped identifier;
- `title`: short user-facing name;
- `category`: a consistent grouping such as runtime, permissions, storage, compatibility, or feature;
- `description`: what the check verifies;
- `run()`: an async check function that returns a normalized result.

The normalized result shape is:

~~~json
{
  "id": "plugin.example.runtime-start",
  "status": "pass",
  "summary": "Plugin runtime started successfully.",
  "details": []
}
~~~

The allowed status values are `pass`, `warn`, `fail`, and `skip`. The `details` field is optional and contains only short, non-sensitive diagnostic messages. A runner-level exception or timeout is converted into a `fail` result for that check; a missing permission or unavailable optional capability should normally be reported as `skip` or `warn`, not misrepresented as a host failure.

Checks can be run individually or as a selected group. Results must use this same shape across plugins.
- Handle unavailable capabilities, denied permissions, timeouts, and unsupported host versions as explicit outcomes.
- Keep checks isolated: one failed check must not prevent unrelated checks from completing.
- Keep execution bounded and avoid unbounded loops, background polling, or hidden work.

The shared core is a reusable code pattern, not a privileged service. It does not grant capabilities or bypass the EXTENZA permission broker.

### 2. Plugin-specific checks

Each plugin supplies only the checks relevant to its own features. Examples include:

- startup and lifecycle behaviour;
- required capability availability and permission state;
- plugin-owned storage read/write behaviour, when declared and granted;
- feature-specific configuration and internal consistency;
- compatibility with the EXTENZA API version the plugin declares.

A plugin must not request a capability solely because the shared diagnostics core knows how to describe it. Capabilities remain opt-in, least-privilege, and default-off.

### 3. Admin Diagnostics dashboard

Admin Diagnostics remains the central user-facing tool for deeper testing and troubleshooting. It will use the same check/result contract as other plugins, while adding host/plugin overview and diagnostic presentation through UI capabilities actually supported by the installed EXTENZA version.

The current EXTENZA v1 UI boundary is the host-rendered plain-text ui.panel.show contribution. This design does not assume HTML, DOM access, arbitrary plugin screens, or browser-chrome injection.

### 4. Compatibility and reuse

Future plugins should start from the same reference structure and diagnostics contract. They should:

1. retain the shared check/result conventions;
2. add only their own feature checks;
3. declare a unique plugin ID and accurate API compatibility range;
4. request only the capabilities they actually use;
5. use their own publisher identity and signing key;
6. pass the common diagnostics-contract and package compatibility tests.

Do not copy publisher private keys, package signatures, or plugin identities when creating a new plugin.

## EXTENZA v1 implementation boundary

The current plugin runtime evaluates the declared JavaScript entry point in an isolated sandbox and injects the extenza.request(capabilityId, capabilityVersion, payload) host API. Do not assume that separate plugin files can be imported or executed as modules.

Until EXTENZA exposes a separately versioned shared-module loader, the reusable core must be bundled into each plugin's own entry point from the approved reference implementation. This avoids a runtime dependency on Admin Diagnostics and keeps each plugin independently installable. A future host-provided shared library would require its own versioned API and security review.

All privileged operations must continue through the native permission broker. Diagnostics must not read cookies, credentials, page DOM, arbitrary files, or full browsing history. Do not send telemetry or network data as part of routine diagnostics. Redact sensitive values from all diagnostic output.

## Initial scope

The first Admin Diagnostics release remains a basic framework: a simple dashboard entry point, a small set of safe example checks, and clearly marked extension points. It is not a full diagnostics suite. The shared core should be small and stable before more checks are added.

## Acceptance criteria

- [ ] A documented shared check/result contract exists.
- [ ] Admin Diagnostics uses the shared contract for its own checks.
- [ ] A second sample plugin can reuse the same core without installing Admin Diagnostics.
- [ ] Checks handle denied permissions, unavailable capabilities, and failures safely.
- [ ] Capability declarations remain least-privilege and default-off.
- [ ] No plugin can use diagnostics to bypass host permissions or sandbox boundaries.
- [ ] Common contract tests can be run against each plugin.
- [ ] Runtime/UI claims match the actual EXTENZA host API; unsupported UI is not simulated or claimed.

## Current implementation status

This document records the approved architecture. The existing Admin Diagnostics repository is still a starter skeleton. The shared runner, normalized result implementation, dashboard integration, and second-plugin reuse demonstration remain future implementation and validation work.
