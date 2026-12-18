# Resource declaration review follow-up

The initial implementation was reviewed at `f3f048f`. Parser fixes are in
`0773c76`. The comparison tool and workflow are in `385782c`, with the same
generated sources. The original feature base is `deb4c8a`. All checks used
macOS arm64, Node 22.24.0, npm 10.9.9, Tree-sitter CLI 0.26.6, Node runtime
0.25.1, TypeScript 7.1.2 and OpenSpec 1.1.1. The Microsoft suites are pinned
at `715a8bf8d11b6ffac48be74167ea8caefa09e7a7`.

## Reproduction and corrections

Before editing the grammar, the first 378 focused comparisons reproduced 24
`onlyCompiler` and 14 `onlyTreeSitter` outcomes. Of 60 resource corpus parses,
22 failed. Both dialects failed the Unicode recovery test. The original
projection reported six extra declarations and eight spurious changes to
loop bodies and combined wrappers. Strengthening the projection exposed
eight wrong initializer shapes that matched on spans alone.

| Review | Correction and regression coverage |
| --- | --- |
| R1 | Logical comparisons keep their binary operator and both comparisons. Generic union and intersection calls still work. |
| R2 | A multiline comment after `let` preserves a declaration. Restricted boundaries handle `return` and contextual `using`. A trailing line comment stays inside the declaration. |
| R3 | Calls and indexing on constructed objects and postfix updates bind inside `await`. A parenthesized assignment remains valid. |
| R4 | A same-line keyword check works without ASI in headers. Newlines before `of` remain valid. Digits, `_` and `$` continue identifiers after `in` and `instanceof`. |
| R5 | Locale-independent whitespace handling preserves token ranges and keeps the following statement separate after a missing initializer. |
| R6 | Classic headers require a semicolon. Only `in` accepts an unparenthesized sequence. Iteration preserves contextual names, initializers and multiple bindings. Definite assignment assertions retain the type. |
| R7 | Check the loop body field before the header and recognize the combined `export declare` context. |
| R8 | Verify anonymous keywords and compare the initializer chain and binary operator. Simulate a missing keyword and incorrect nesting with equal spans. |

See the [corpus](../../../test/corpus/resource-regressions.txt),
[compiler examples](../../../test/differential/resource-cases.mjs),
[projection tests](../../../test/differential/resources.test.mjs) and
[Node tests](../../../bindings/node/resources_test.js). Both dialects now
explicitly list `identifier` as a possible expression statement child in
`node-types.json`. This reflects the contextual identifier before a line
break. There are no new named nodes compared with `f3f048f`. Query checks
still capture resource keywords, bindings and equals operators. The scanner
has no new persistent state.

## Verification

Run the [verification commands](../../../CONTRIBUTING.md#verification) and
[Microsoft setup](../../../test/differential/README.md#compare-the-microsoft-corpus).
For the structural run and review comparison use the following commands.
Repeat the [base build](../../../test/differential/README.md#compare-csts-across-revisions)
with `base=f3f048f` and `base=deb4c8a`. Keep a separate report for each.

```sh
npm run test:corpus -- --include Resource --show-fields
npm run test:differential -- --require-resources openspec/changes/support-resource-declarations/base-lists.txt \
  --baseline test/differential/microsoft.txt "$cases/compiler" "$cases/conformance"
npm run --silent test:cst -- --base "$snapshot" \
  "$cases/compiler" "$cases/conformance" > "build/$base.jsonl"
```

Lint, all 303 corpus parses, 73 focused corpus parses with fields, 26 Node
tests and 394 focused compiler comparisons passed. Incremental tests insert
and remove edits and compare the resulting trees with fresh parses. The
full compiler check retained all 163 original list identities and matched
201 lists (80 async) in 89 files. All 15,983 inputs reproduced the reviewed
baseline with 803 compiler syntax errors, 459 `onlyCompiler` and 111
`onlyTreeSitter`. Both committed ABI 15 parsers regenerated cleanly. The
full reports repeated byte for byte after regeneration. Strict OpenSpec
validation passed before and after the workflow archive.

## CST review

The [path manifest](cst-changes.tsv) records the first affected construct
or change category for each comparison. A dash means the entire tree matched.
Both runs exited 1 with complete summaries, indicating differences for review.
The two reports cover 467 distinct changed virtual paths. The comparison
includes recovery, anonymous tokens, fields, comments and ranges.

| Category | From `deb4c8a` | From `f3f048f` | Explanation |
| --- | ---: | ---: | --- |
| comments | 0 | 302 | Restored the pre-feature CST exactly. Ignoring comments and ranges also leaves the same ordered tokens, fields and nesting as the reviewed parser. |
| logical | 0 | 2 | Restored both parser ambiguity fixtures for `&&` and `\|\|`. |
| await | 1 | 2 | The generic call or postfix update now belongs to the awaited operand. |
| assertion | 2 | 2 | In `<number>temp++` and the decrement variant, the assertion covers the update, as in the compiler. |
| invalid-update | 2 | 2 | Postfix binding also changes token nesting for invalid `++x++` and `--x--`. Both Tree-sitter versions accept them. TypeScript rejects them and both files remain in the baseline. |
| recovery | 39 | 44 | Both trees contain errors. Changes include comment ranges, modifier and decorator recovery, keyword versus identifier tokens and where malformed statements synchronize after grammar state changes. |
| accepted | 22 | 0 | Compiler-accepted resource cases now parse. |
| rejected | 1 | 0 | The invalid awaited indexed assignment now produces an error. |
| declaration | 68 | 0 | Real resource lists replace assignment and await expression trees. |
| index | 1 | 0 | Ordinary `using[a]` stays an indexed assignment. |
| arguments | 3 | 0 | `f(g < A, B > +(7))` has two comparison arguments. |
| precedence | 6 | 0 | Non-null assertions bind before unary, binary and member operations. A cast with `as` follows the awaited operand. |
| Total | 145 | 354 | No status changes relative to the reviewed parser. |

The [initial verification](verification.md) details all 23 status changes
against the feature base. Recovery differences remain visible for review.
Matching the compiler's error status or the resource projection does not
establish full AST equivalence.
