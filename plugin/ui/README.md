# UI contribution boundary

EXTENZA v1 supports one deliberately narrow UI contribution: `ui.panel.show`.
The host renders a native information dialog from plain-text title and message
fields. The host enforces length limits, rejects control characters, and
rate-limits each plugin. The user must explicitly grant the capability.

This is **not** an HTML renderer, DOM, WebView, arbitrary plugin screen, or
custom browser-chrome injection API. Files placed in this folder are not loaded
or executed by the browser. A richer declarative UI contract requires a separate
versioned design, security review, lifecycle rules, and resource limits.
