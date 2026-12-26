# Independent SYNTAX diagnostics reuse example

This source-level example demonstrates a second plugin consuming the reusable diagnostics core without installing or importing the separate Admin Diagnostics plugin.

## Run

From `syntax-foundation/`:

```js
const { createSamplePluginDiagnostics } = require("./examples/independent-sample-plugin");
const diagnostics = createSamplePluginDiagnostics({
  configuration: { enabled: true },
  featureProbe: async () => true
});
const report = await diagnostics.run();
```

The sample contributes only its own `sample.*` checks and uses the shared normalized result contract and runner. It has no Admin Diagnostics dependency and no additional runtime dependencies.

## Runtime boundary

This is a Node/CommonJS reuse demonstration, not an installable SYNTAX plugin. The current SYNTAX host draft does not provide a verified shared-module loader. A real plugin entry point must bundle the approved shared core into its own entry point and use its own plugin identity, publisher identity, declared capabilities and host adapter. This example does not create or claim any of those runtime/package properties.
