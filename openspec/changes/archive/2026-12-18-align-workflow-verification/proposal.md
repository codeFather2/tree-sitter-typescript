## Why

The project needs reproducible instructions for selecting a corpus dialect,
verifying a resolved compiler disagreement and interpreting earlier test runs.

## What Changes

- Check the documented Node.js 22 environment on a clean copy of the project.
- Explain the CLI's observed behavior for unmarked cases in this repository.
- Require a test for a baseline removal in the requirement itself.
- Load both current specifications in the OpenSpec context and keep follow-up
  verification records in the change that performed the checks.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `grammar-workflow` makes the test evidence for each resolved case explicit.

## Impact

Only documentation and OpenSpec artifacts change. The parser, test inputs,
compiler baseline, CI and generated code stay unchanged.
