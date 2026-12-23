# UI entry-point placeholder

The current EXTENZA plugin runtime executes JavaScript in an isolated
JavaScriptSandbox. It does **not** currently provide a DOM, WebView, HTML
renderer, or `browser.ui.contribute` capability.

This folder reserves a place for future plugin-owned UI assets. Do not load
these files into the open-web browser or assume they are active. A future
versioned UI contract must define trusted host rendering, lifecycle, escaping,
resource limits, and permission boundaries before this directory is used.
