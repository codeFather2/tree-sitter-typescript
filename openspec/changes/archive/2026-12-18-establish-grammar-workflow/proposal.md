## Why

A parser can accept a program while assigning the wrong role to a declaration.
Contributors also need a way to distinguish a measured optimization from a change in test inputs.

## What Changes

- Give contributors and agents one OpenSpec workflow for TS and TSX.
- Connect the corpus, Microsoft fixtures, incremental tests and generated parsers to PR evidence.
- Require comparable base and candidate measurements for non-functional work.

## Capabilities

### New Capabilities

- `grammar-workflow` defines the evidence needed to review a grammar change.

### Modified Capabilities

None.

## Impact

Repository instructions, contributor documentation, OpenSpec configuration and
the pull request template change. Parser behavior, generated sources, CI triggers
and package dependencies stay the same.
