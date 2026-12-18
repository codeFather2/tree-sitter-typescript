## Why

Acceptance tests missed changed nesting of logical operators and awaited
expressions in `f3f048f`. Shared rules can affect unrelated TS and TSX files
even when every syntax baseline entry stays the same.

## What Changes

- Require a CST comparison with the base revision for changes to shared
  grammar rules or scanners, using both pinned Microsoft suites.
- Provide a reproducible command and require evidence for each kind of change,
  including comment movement, recovery and changes in acceptance.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `grammar-workflow` adds review of concrete trees across revisions.

## Impact

This workflow change affects contributor guidance, agent instructions, the
PR checklist and differential tooling. It introduces no language or ABI changes.
The resource fixes remain under `support-resource-declarations`.
