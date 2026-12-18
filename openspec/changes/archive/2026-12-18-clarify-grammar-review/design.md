## Context

A fixture can be meaningful in one dialect even if both generated parsers
accept it. The locked compiler rejects an unadorned generic arrow `<A>(...) => ...`
in TSX. Selecting both dialects blindly would freeze that discrepancy in a test.

## Goals / Non-Goals

Exercise each shared case twice. Preserve the existing grammar, expected CSTs
and compiler baseline. Keep one-off measurements out of the language contract.

## Decisions

- Use two explicit language markers for shared trees and one for a dialect-specific
  expectation. Check existing snippets against the pinned compiler before migration.
- Start `typescript-syntax` with behavior covered by existing corpus and Node tests.
- OpenSpec 1.1.1 rejects an empty delta. For a one-off optimization, validate a
  change-local `parser-performance` scenario and archive with `--skip-specs`.
  A permanent requirement goes through normal archive. Keep design detail
  proportional to the change.
- A maintainer can approve a specific baseline addition. A contributor records
  the decision and the affected case in the PR.

## Risks / Trade-offs

Legacy compatibility cases can differ from Microsoft in both dialects.
Explicit coverage preserves those trees without treating them as proof of
current Microsoft syntax. A corpus-only migration needs no parser benchmark.
