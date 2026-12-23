# EXTENZA Master Plugin Template — Master Plan

**Purpose:** Establish one reusable foundation for the EXTENZA plugin ecosystem, with Admin Diagnostics as its first reference implementation.

**Status:** Approved planning document. This is a plan, not evidence that implementation has started or that any checklist item is complete.

## Architecture

Build the **EXTENZA Master Plugin Template** as the foundation for the entire plugin ecosystem.

It should make creating a new plugin mostly a matter of choosing what the plugin does, adding its specialist functionality, and configuring its permissions.

### Overall structure

The architecture has four connected parts:

- **Universal core:** the reusable baseline included in every plugin.
- **Specialist modules:** optional feature-specific components added only when needed.
- **Diagnostics:** a shared testing engine, with Admin Diagnostics as the central dashboard for deeper testing and troubleshooting.
- **Development tools:** creation, validation, and packaging support.

## Phase 1 — Build the universal foundation

This is the part every plugin receives.

| Component | What it provides |
|---|---|
| Plugin identity | Name, ID, description, version, author |
| Manifest system | Plugin configuration and requirements |
| UI framework | Consistent native host-rendered interface contracts |
| Lifecycle manager | Install, initialise, start, stop and uninstall |
| Permission manager | Secure capability declarations and checks |
| Storage framework | Isolated storage for each plugin |
| Event system | Controlled communication with EXTENZA |
| Error handling | Consistent errors and recovery |
| Logging | Structured, privacy-conscious logs |
| Compatibility | Host API and runtime compatibility checks |

**Goal:** Developers should not need to rebuild these features for every plugin.

## Phase 2 — Universal diagnostics and testing

Admin Diagnostics becomes the reference implementation.

Every plugin receives the lightweight shared diagnostics engine, without requiring the full Admin Diagnostics plugin to be installed.

It will support:

- Installation and package integrity tests.
- Security and permission checks.
- Compatibility tests.
- Lifecycle tests.
- Functionality tests.
- Storage tests.
- Performance monitoring.
- Stability and error detection.
- Update regression tests.

### Standard results

- **Healthy:** checks passed.
- **Warning:** something needs attention.
- **Failed:** a required check failed.
- **Not Tested:** no test result available.

Diagnostics must have execution limits, respect the sandbox and permission broker, and never automatically repair something without approval.

## Phase 3 — Specialist module system

The foundation is universal because feature-specific modules are optional. Rather than putting every possible feature into every plugin, create optional specialist modules.

| Specialist module | Functionality |
|---|---|
| AI module | Model connections, inference, AI tools, conversations and monitoring |
| Trading module | Market data, strategy testing, risk controls and execution monitoring |
| Automation module | Triggers, workflows, scheduling and controlled actions |
| Developer module | Code editors, build tools, debugging and dependency management |
| Website and application module | Editors, previews, project management and publishing integrations |

More specialist modules can be added later without changing the universal foundation unnecessarily.

## Phase 4 — Master template generator

Once the foundation is stable, build a plugin creation system.

It should eventually let us:

1. Create a new plugin from the master template.
2. Enter its name and description.
3. Select its specialist modules.
4. Configure its capabilities and permissions.
5. Generate its plugin structure automatically.
6. Generate its initial diagnostics and tests.
7. Validate compatibility.
8. Build and package it for EXTENZA.

This is where repetitive development work should be reduced substantially.

## Phase 5 — Security and quality standards

Before declaring the template ready, it must pass:

- Permission isolation tests.
- Sandbox enforcement tests.
- Plugin failure and recovery tests.
- Compatibility tests.
- Storage isolation tests.
- Package and signature validation.
- Diagnostics execution-limit tests.
- Update and rollback safety tests.

No plugin should be able to bypass EXTENZA's security boundaries just because it uses the template.

## Phase 6 — Prove it works

Use three different plugins to validate the foundation:

| Test plugin | What it proves |
|---|---|
| Admin Diagnostics | Shared diagnostics and testing |
| Basic AI plugin | Specialist module integration |
| Basic automation plugin | Events, lifecycle and controlled actions |

These should be separate plugins. The foundation must work without requiring Admin Diagnostics to be installed.

## Development order — Master implementation checklist

The following is the prescribed sequence. Checklist ticks represent verified work only; planning or documentation alone does not mean implementation is complete.

1. [ ] **Inspect existing Admin Diagnostics and EXTENZA architecture** — Establish the actual host contracts and current plugin implementation.
2. [ ] **Define the official plugin development standard** — Document the interfaces, security rules and versioning.
3. [ ] **Build the universal plugin core** — Implement the reusable baseline.
4. [ ] **Build the shared diagnostics engine** — Implement common test contracts, runner and results.
5. [ ] **Build the compatibility and security framework** — Validate permissions, lifecycle, packages and host compatibility.
6. [ ] **Convert Admin Diagnostics into the reference plugin** — Use the foundation rather than duplicating it.
7. [ ] **Create specialist module interfaces** — Prepare optional AI, trading, automation and developer extensions.
8. [ ] **Build the master template generator** — Automate creation and initial configuration.
9. [ ] **Validate with independent test plugins** — Prove reuse, isolation and compatibility.
10. [ ] **Freeze and release Master Template v1.0** — Document the stable baseline and future upgrade process.

## Three fundamental architectural decisions

1. **The foundation must remain lightweight.** A simple utility plugin should not carry an entire AI or trading framework.
2. **The foundation must be independent.** Admin Diagnostics is a consumer and dashboard, not a dependency for other plugins.
3. **Everything must be upgradeable safely.** Use versioned interfaces, compatibility checks and controlled migrations to prevent improvements from breaking existing plugins.

## Completion vision

Build this as a separate, clearly documented **EXTENZA Master Plugin Template**, with Admin Diagnostics as its first reference implementation.

The template should become the starting point for every future EXTENZA plugin, while the generator automates as much repetitive work as possible.

The template must be capable of evolving. We should not have to redesign the entire foundation every time we invent a new type of plugin.

## Scope and approval boundary

This document records the approved plan and sequence. It does not authorise unrequested changes to the EXTENZA browser, release workflow, APK, or unrelated repositories. Implementation should begin only when the user explicitly asks to start or continue the work.

Any additional recommendations must be clearly labelled as proposals and must not silently alter this plan.
