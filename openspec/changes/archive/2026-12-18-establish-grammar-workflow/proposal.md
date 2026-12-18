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

This assessment covers only `establish-grammar-workflow` (commit `3b18583`).
It changes repository instructions, contributor documentation, OpenSpec
configuration and the pull request template. The ABI migration, parser updates,
CI trigger changes and dependency updates belong to earlier commits on the branch.
