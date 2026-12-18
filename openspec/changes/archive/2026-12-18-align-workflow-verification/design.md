## Context

The compatibility workflow uses Node.js 22. Earlier local checks used Node.js
26.13.1. The CLI's choice of parser for unmarked cases also depends on the
position of the case in the run.

## Goals / Non-Goals

Document the tested setup and require evidence for baseline removals. Keep the
current runtime recommendation, dialect markers and language requirements.

## Decisions

- Re-run checks on Node.js 22 and record the actual versions in this change.
- Explain the unmarked-case behavior for the locked CLI and current grammar
  order. Keep explicit markers as the portable way to select the dialects.
- Preserve the original and subsequent verification records in Git. Commit
  `3b18583` established the workflow. Commit `5703bb5` added scope and test
  details to that archive. This change leaves both existing archives intact.
  Record future corrections and reruns in the follow-up change.

## Risks / Trade-offs

The CLI can change how it resets the parser. The diagnostic example uses
TS-only and TSX-only inputs so a future contributor can check the behavior.
