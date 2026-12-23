# UI contribution boundary

EXTENZA v1 supports one UI contribution: \`ui.panel.show\`. The host renders a
native information panel from plain-text title and message fields. The host
validates field count, text types, control characters and length limits, and
rate-limits requests. The user must explicitly grant the capability.

This is not an HTML renderer, DOM, WebView, arbitrary plugin screen or custom
browser-chrome API. This release intentionally uses only the native panel.
