## Why

Contributors need an unambiguous way to choose a capability, exercise both
dialects, and decide which verification and approval records belong in a PR.

## What Changes

- Define when A/B evidence applies and how to handle a zero baseline.
- Mark corpus dialects explicitly and document the expected incremental comparison.
- Establish a syntax capability and a path for one-off optimization measurements.
- Identify who can approve new disagreements and record the evidence for the
  previous workflow change.

## Capabilities

### New Capabilities

- `typescript-syntax` records the existing distinction between import phases and contextual bindings in TS and TSX.

### Modified Capabilities

- `grammar-workflow` clarifies required checks, artifact selection and review evidence.

## Impact

This change updates instructions, specifications, review templates, corpus
metadata and the Node incremental comparison. Parser sources and baseline
entries stay the same.
