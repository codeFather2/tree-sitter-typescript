## Context

The two dialects share grammar rules. The project already tests expected trees,
Node bindings and acceptance against Microsoft TypeScript. Branch CI is manual,
so an agent needs a reproducible local route to the same evidence.

## Goals / Non-Goals

Make evidence discoverable from a clean checkout and keep specifications usable
by any agent with the OpenSpec CLI. This change introduces no parser fixes,
new CI jobs, timing thresholds or package publishing steps.

## Decisions

- Keep the review requirements in a single OpenSpec capability. Use AGENTS.md as
  the entry point, CONTRIBUTING.md for commands and a PR template for results.
- Use the existing locked compiler and pinned Microsoft fixtures. Preserve the
  distinction between syntactic diagnostics, later checks and the public tree.
- Separate repeatable size measurements from timing samples. A mixed change
  supplies both a syntax regression test and A/B results.

## Risks / Trade-offs

- A full compiler comparison needs a fixture checkout. Document sparse checkout
  and how to reuse the same pinned revision.
- A passing acceptance check can hide a tree regression. Require the relevant
  CST fields and compare edited trees for ambiguous or scanner changes.
- Timings vary with hardware and cache state. Record both builds on the same
  workload, warm up, repeat and report medians.
