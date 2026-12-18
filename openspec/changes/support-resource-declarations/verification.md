# Resource declaration verification

## Scope

The maintainer approved the proposed CST and the full diagnostic scope,
including the 12 cases subject to later checks, before implementation.
The base was `deb4c8a`. Proposal `1a39bcc` changed only OpenSpec files.
Candidate [757966c](https://github.com/codeFather2/tree-sitter-typescript/commit/757966c52189fd812203044b5bde4e1ab1e003af)
implements the TS and TSX syntax change. No optimization is claimed.

On both base dialects, `using x = f();` produced an `expression_statement`
with an `assignment_expression`. For `await using x = f();`, an
`await_expression` enclosed the assignment. Both parsed without errors.
The [new CST and query migration](../../../README.md#resource-declarations)
apply in both dialects.

## Reproduction

Local macOS 26.5.1 arm64, Node 22.24.0, npm 10.9.9, Tree-sitter CLI 0.26.6,
Node binding 0.25.1, TypeScript 7.1.2 and [Microsoft fixtures at 715a8bf](https://github.com/microsoft/TypeScript/tree/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases).
The base ran `npm ci` and `npm run build:node` in a clean source snapshot.
The original comparison reproduced 593 disagreements in 15,983 virtual files.

Before editing the grammar, the structural check reported 163 missing lists
in 68 jointly accepted files. The smallest covering nodes were 99 assignments,
54 await expressions and 10 sequences. All 24 initial corpus runs failed.
For a like-for-like comparison, the final runner, resource examples and
corpus were also run against the base parser and its original baseline.
That reproduced [the exact 163 identities](base-lists.txt) byte for byte.

| Check | Base | Candidate |
| --- | ---: | ---: |
| Resource corpus passes including dialect repetitions | 1/34 | 34/34 |
| Focused syntax disagreements across 288 inputs | 58 | 0 |
| Focused structural errors in jointly accepted inputs | 45 | 0 |
| Microsoft files with compiler syntax errors | 803 | 803 |
| `onlyCompiler` | 481 | 459 |
| `onlyTreeSitter` | 112 | 111 |
| Microsoft files containing lists accepted by both | 68 | 89 |
| Compiler lists in those files | 163 | 201 |
| Missing / extra / changed lists | 163 / 0 / 0 | 0 / 0 / 0 |

All 104 sync and 59 async base lists were retained. The candidate matched
121 sync and 80 async lists. The additional 38 lists came from newly accepted
inputs. The [comparison](../../../test/differential/resources.mjs) measures
resource structure only. It makes no claim of general AST equivalence.

Follow the [fixture setup](../../../test/differential/README.md#compare-the-microsoft-corpus)
and set `cases` as documented there. Run from the repository root.

```sh
npm run generate
npm run build:node
npm run lint
npm run test:corpus
npm test
npm run test:differential
npm run test:differential -- \
  --require-resources openspec/changes/support-resource-declarations/base-lists.txt \
  --baseline test/differential/microsoft.txt "$cases/compiler" "$cases/conformance"
```

The candidate passed lint, 264 corpus parses, 19 Node tests and all 288
focused comparisons. The full command passed against the reviewed baseline.
A negative control against focused examples instead of Microsoft fixtures
reported all 163 lost identities and exited with status 1.

## CST, recovery and edits

- The [corpus](../../../test/corpus/resources.txt) has 16 cases marked for both
  languages and two separate JSX expectations. [Focused examples](../../../test/differential/resource-cases.mjs)
  include Unicode, nested lists, comments, competing expressions and recovery.
- The scanner checks line terminators inside comments. Its resource-specific
  equals token leaves a dangling `=` to recovery before `;` so that `next();`
  remains a separate statement. Lookahead preserves token ranges. No persistent
  scanner state or serialization changes were needed.
- The [Node tests](../../../bindings/node/resources_test.js) exercised 46 edits
  in both directions across TS and TSX, including JSX. Incremental and fresh
  trees agreed on all nodes, ranges, anonymous tokens, fields and error status.
  Combined JS and dialect queries captured bindings, keywords and operators.
- Both node schemas changed for `declaration`, `using_declaration`,
  `for_statement`, `for_in_statement`, `await_expression` and
  `non_null_expression`. An unparenthesized assignment cannot serve as the
  operand of `await`. Calls and non-null assertions bind inside the operand.
  The non-null schema now uses the `expression` supertype without redundant
  alternatives. The [call and comparison case](../../../test/corpus/resources.txt#L285)
  checks generic calls against less-than comparisons.
- On a clean `757966c` checkout, `npm run generate` left no differences or
  untracked files under either generated directory. Both `parser.c` files
  declare `LANGUAGE_VERSION 15`.

## Review of all 23 baseline removals

The first input is under `compiler/`. The others are in the pinned
[usingDeclarations directory](https://github.com/microsoft/TypeScript/tree/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases/conformance/statements/VariableStatements/usingDeclarations).
The first 22 had no compiler syntax error and now parse without Tree-sitter
errors. The last had a compiler syntax error and now triggers recovery.
No entries were added or changed direction. Later codes are selected
`getSemanticDiagnostics()` results from individual programs with the runner's
options. An em dash means no relevant later check is needed for the fix.

| Fixture | Later code | Verified behavior |
| --- | --- | --- |
| `usingDeclarationWithNewline.ts` | — | [Two expression statements](../../../test/corpus/resources.txt#L139) |
| `awaitUsingDeclarations.11.ts` | TS1495 | [Export and declare wrappers](../../../test/differential/resource-cases.mjs#L40) |
| `awaitUsingDeclarations.16.ts` | TS1546 | [Typed ambient lists](../../../test/corpus/resources.txt#L260) |
| `awaitUsingDeclarations.8.ts` | TS1155 | [No initializer](../../../test/differential/resource-cases.mjs#L24) |
| `awaitUsingDeclarationsInForAwaitOf.2.ts` | — | [Async binding named of](../../../test/corpus/resources.txt#L23) |
| `awaitUsingDeclarationsInForAwaitOf.3.ts` | TS1123 | [Empty async list in for await](../../../test/differential/resource-cases.mjs#L46) |
| `awaitUsingDeclarationsInForAwaitOf.ts` | — | [Independent iteration and disposal](../../../bindings/node/resources_test.js#L32) |
| `awaitUsingDeclarationsInForIn.ts` | TS1494 | [Async list with in](../../../test/differential/resource-cases.mjs#L49) |
| `awaitUsingDeclarationsInForOf.1.ts` | — | [Async disposal in a sync loop](../../../test/corpus/resources.txt#L23) |
| `awaitUsingDeclarationsInForOf.2.ts` | — | [First of is the binding](../../../test/differential/resource-cases.mjs#L46) |
| `awaitUsingDeclarationsInForOf.3.ts` | TS1492 | [Object pattern](../../../test/differential/resource-cases.mjs#L50) |
| `awaitUsingDeclarationsInForOf.4.ts` | — | [Binding and operator distinguished by position](../../../test/differential/resource-cases.mjs#L46) |
| `awaitUsingDeclarationsInForOf.5.ts` | TS1123 | [Empty async list](../../../test/corpus/resources.txt#L54) |
| `usingDeclarations.13.ts` | TS1491 | [Export and declare wrappers](../../../test/differential/resource-cases.mjs#L39) |
| `usingDeclarations.16.ts` | TS1545 | [Ambient binding without a value](../../../test/corpus/resources.txt#L260) |
| `usingDeclarations.8.ts` | TS1155 | [No initializer](../../../test/corpus/resources.txt#L101) |
| `usingDeclarationsInForAwaitOf.ts` | — | [Async iteration only](../../../test/corpus/resources.txt#L23) |
| `usingDeclarationsInForIn.ts` | TS1493 | [Binding with in](../../../test/corpus/resources.txt#L54) |
| `usingDeclarationsInForOf.1.ts` | — | [Sync iteration and disposal](../../../test/corpus/resources.txt#L23) |
| `usingDeclarationsInForOf.3.ts` | TS1492 | [Object pattern](../../../test/corpus/resources.txt#L54) |
| `usingDeclarationsInForOf.4.ts` | TS1155 on the last loop | [Classic loop with of as a name](../../../test/corpus/resources.txt#L79) |
| `usingDeclarationsWithObjectLiterals1.ts` | — | [Typed object initializer](../../../test/differential/resource-cases.mjs#L6) |
| `awaitUsingDeclarations.4.ts` | — | [TS1005 during parsing, error without an array binding](../../../test/corpus/resources.txt#L223) |
