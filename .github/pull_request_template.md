## Scope

<!-- Keep the sections that apply. For mixed changes, include syntax and A/B evidence.
     Link the OpenSpec change. Identify the affected dialects, base revision, observed
     behavior, intended result and any incompatible CST or query changes. -->

## Syntax evidence

<!-- Link the test and Microsoft fixture or include the minimal example and compiler result. -->

- [ ] Linked corpus case and matching TypeScript compiler result or Microsoft fixture, including JS/JSX where applicable
- [ ] Reproduced the bug on the base revision and covered competing interpretations where relevant
- [ ] Checked shared syntax in TS and TSX, explicitly marked dialect-specific cases
- [ ] Verified affected CST nodes, fields and query captures
- [ ] Compared incremental and fresh parses for scanner or ambiguity changes

## A/B results for non-functional changes and optimizations

<!-- Include both revisions, host, tool versions, flags, exact inputs and commands.
     Report medians from at least five measured runs per variant after warm-up.
     One observation per variant suffices for deterministic metrics.
     Use absolute change when A is zero. -->

| Comparison | Details |
| --- | --- |
| Base / candidate commits | |
| Host, tool versions and flags | |
| Inputs and commands | |
| Warm-up and sampling | |

| Metric and unit | A · base | B · candidate | Change | Runs per variant |
| --- | ---: | ---: | ---: | ---: |
| | | | | |

## Grammar verification

- [ ] Both generated parsers reproduce with the locked CLI and use ABI 15
- [ ] Rebuilt the Node binding and ran lint, corpus, Node and focused differential checks
- [ ] Ran both pinned Microsoft suites and reviewed individual baseline additions and removals
- [ ] Linked separate approval for any new compiler disagreements
- [ ] Updated OpenSpec tasks and ran strict validation

<!-- Summarize results, changed baseline entries and any checks that could not run. -->
