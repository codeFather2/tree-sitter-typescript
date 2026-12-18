## Scope

<!-- Keep the sections that apply. For mixed changes, include syntax and A/B evidence.
     Link the OpenSpec change. Identify the affected dialects, base revision, observed
     behavior, intended result and any incompatible CST or query changes. -->

## Syntax evidence

<!-- Link the test and Microsoft fixture or include the minimal example and compiler result. -->

- [ ] Linked corpus case and pinned compiler result or matching Microsoft fixture, including JS/JSX where applicable
- [ ] Reproduced the bug on the base revision, tested competing interpretations and paired any rejection or recovery with the nearest valid form
- [ ] Used both `:language(typescript)` and `:language(tsx)` for shared cases and only the applicable marker for each dialect-specific case
- [ ] Verified affected CST nodes, fields and query captures
- [ ] For scanner or ambiguity changes, reparsed with the edited previous tree and matched the fresh CST, including fields and `hasError`

## A/B results for non-functional changes and optimizations

<!-- Applies to non-functional work affecting the generated parser, speed, size or
     memory use. Documentation-only and CI-only changes are exempt.
     Use identical inputs. Identify both revisions, host, tool versions, flags, inputs and commands.
     Report medians from at least five measured runs per variant after warm-up.
     One observation per variant suffices for deterministic metrics.
     Report percentage change for nonzero A, otherwise B minus A in the original units. -->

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

- [ ] Regenerated files match committed `typescript/src` and `tsx/src` with the locked CLI and ABI 15
- [ ] Rebuilt the Node binding and ran lint, corpus, Node and focused differential checks
- [ ] Ran both pinned Microsoft suites and reviewed individual baseline additions and removals
- [ ] For shared grammar or scanner changes, ran `npm run test:cst` including recovery on both Microsoft suites, linked changed paths and explained each kind of difference
- [ ] Explained each removed case and linked a test confirming its intended CST or recovery
- [ ] Recorded or linked explicit project maintainer approval for every new baseline entry
- [ ] Recorded verification results in OpenSpec tasks and ran strict validation

<!-- Include base and candidate revisions, versions, commands, coverage and
     regression tests. Explain changes to comments, fields, tokens, ranges
     and error status. Record any checks that could not run. -->
