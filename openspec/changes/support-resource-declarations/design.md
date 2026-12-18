## Context

The [shared assignment rule](../../../common/define-grammar.js) accepts an
optional `using` before the left operand. On `deb4c8a`, `using x = f();`
therefore yields an `assignment_expression`. An outer `await_expression`
can hide the same mistake. Both cases pass an acceptance-only comparison.

The existing audit used `c1e073d`. The grammar, generated parsers and
Microsoft baseline are unchanged through `deb4c8a`. Of 15,983 virtual files,
593 disagree on syntax errors. A separate count in 68 files accepted by
both parsers found 104 synchronous and 59 asynchronous declaration lists.

| Smallest named CST node covering the list | Lists |
| --- | ---: |
| `assignment_expression` | 99 |
| `await_expression` | 54 |
| `sequence_expression` | 10 |

These are lists, not individual bindings. They do not contribute to the 593.
Reproduce both counts before changing the parser.

## Goals / Non-Goals

- Give TS and TSX consumers one way to find resource declarations and their
  bindings in statements, classic loops and iteration headers.
- Match the pinned compiler's syntactic diagnostics in the selected fixtures.
  Keep later checks such as disposability and valid declaration context out
  of the grammar.
- Limit structural comparison to resource lists. A general AST comparator,
  unrelated baseline cleanup and runtime code generation are out of scope.

## Decisions

### Compare structure before changing syntax

Use the [existing runner](../../../test/differential/run.mjs) and its virtual
file splitting, compiler options and dialect selection. For each file without
compiler syntax errors, walk the source file with `forEachChild` and collect
`VariableDeclarationList` nodes with `flags & NodeFlags.Using`. Test the full
mask `(flags & NodeFlags.AwaitUsing) === NodeFlags.AwaitUsing` for async lists.
Testing for any bit would misclassify synchronous lists and ordinary `const`.

Match lists in source order using virtual path, dialect and source span.
Compare from the first keyword through the last declarator, excluding the
statement terminator and trailing trivia. Normalize offsets to a common unit
and test non-ASCII input. Compare declaration context, async mode and ordered
name, type and initializer spans. Exclude the colon from both type spans.
An empty list ends after `using`. Omit wrapper modifiers from the list span.

Keep the base cohort fixed by collecting the compiler lists in files accepted
by both parsers on the base revision. Fail on any lost file, missing, extra
or misclassified declaration, including false positives in files with zero
expected lists. Also check newly accepted fixtures. Keep the existing
acceptance comparison independent so structural successes cannot hide a new
syntax error. Test recovery separately on inputs with compiler syntax errors.

### Give declarations a stable query target

Use one named node with an anonymous `using` token, an optional anonymous
`await` token in field `await` and ordinary `variable_declarator` children.
For `await using x: T = open();` the proposed shape is

```text
(using_declaration
  await: "await"
  "using"
  (variable_declarator
    name: (identifier)
    type: (type_annotation (type_identifier))
    value: (call_expression function: (identifier) arguments: (arguments)))
  ";")
```

Reuse the statement form for `for_statement.initializer`. A header variant
under `for_in_statement.left` ends before the operator and has no terminator.
Keep the outer `for await` token on the loop. The existing `kind` plus bare
`left` convention for `const` would require a second query shape for resources
and a separate place for the disposal modifier. Leave ordinary loops intact.

### Bound contextual lookahead

Remove the optional prefix from assignments. Recognize declarations only in
declaration and loop positions. Keep the identifier path available through
calls, member access, indexed assignments and ambiguous `of` sequences.
Prefer grammar rules and local conflicts. If the grammar cannot distinguish
line terminators in trivia, restrict scanner lookahead to the ambiguous
boundary. Preserve comments, automatic semicolon insertion and the existing
scanner state contract. Any new persistent state must survive serialization.

Read-only probes with Node 22.24.0 and TypeScript 7.1.2 in both dialects
confirmed these decisions. In the table, `\n` denotes LF and async examples
occur inside an async function.

| Input | Compiler parse |
| --- | --- |
| `using\nx = f();` | Two expression statements |
| `await\nusing x = f();` | One async declaration |
| `await using\nx = f();` | Awaited identifier, then assignment |
| `for (using of xs) {}` | Identifier `using` on the left |
| `for (await using of of xs) {}` | Async binding named `of` |
| `for (await using of xs) {}` | Empty async list, TS1123 during checking |
| `for (using x in xs) {}` | Resource list, TS1493 during checking |
| `using x;` | Uninitialized binding, TS1155 during checking |
| `await using [a] = null;` | TS1005 during parsing |

Keep the empty-list exception local to the corresponding iteration header.
Do not make declarators optional throughout the grammar.

### Review the baseline by fixture

Use the [pinned Microsoft checkout](../../../test/differential/README.md#compare-the-microsoft-corpus).
Select the [newline fixture](https://github.com/microsoft/TypeScript/blob/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases/compiler/usingDeclarationWithNewline.ts)
and the [resource directory](https://github.com/microsoft/TypeScript/tree/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases/conformance/statements/VariableStatements/usingDeclarations).
The following command identifies the exact base entries from the repository root.

```sh
git show deb4c8a:test/differential/microsoft.txt |
  grep -E ' (compiler/usingDeclarationWithNewline\.ts$|conformance/statements/VariableStatements/usingDeclarations/)'
```

| Base direction | Cases | Target |
| --- | ---: | --- |
| `onlyCompiler` | 10 | Typed initializer, newline and eight loop fixtures |
| `onlyCompiler` | 12 | Preserve lists subject to later checks, including ambient and exported forms, patterns, missing bindings or values and `for in` |
| `onlyTreeSitter` | 1 | Recover with a syntax error in `awaitUsingDeclarations.4.ts` |

The target is 23 individually demonstrated removals, zero new disagreements
and correct declaration structure for all 163 original lists. A total of
570 disagreements alone would prove neither criterion.

## Risks / Trade-offs

- **Query compatibility.** Consumers looking for assignments must migrate to
  `(using_declaration (variable_declarator name: (identifier) @binding))`.
  Verify local definitions and highlighting against the combined JS and TS
  queries. Match the keyword only in declaration context. ABI 15 preserves
  runtime loading, while the public CST changes.
- **Incremental parsing.** Inserting a newline, `await` or `of` can change
  interpretation outside the edited token. Compare incremental and fresh
  parses after insertion and deletion, including comments and JSX.
- **Compiler-specific behavior.** Recheck the exceptional headers and
  late diagnostics on compiler upgrades. Keep fixtures and expected CSTs
  together so a change in diagnostic phase is visible.

## Review requested

Confirm the declaration node and loop nesting, and whether to include all
12 late-diagnostic cases in this change. The proposed scope includes them
to preserve compatibility with the compiler's parsing phase.

## Review follow-up

Use a local dynamic penalty for speculative leading type separators. This
keeps ordinary union and intersection arguments available without preferring
a split logical operator. Let postfix operations on primaries and member
access on constructed objects bind inside the unary operand of `await`.

Use a stateless external keyword token with same-line lookahead even where
ASI is disabled. Preserve the identifier alternative. Mark the end of the
keyword or equals token before inspecting comments. Inspect a comment for
a restricted line break only at the return and contextual using boundaries.
Share resource lists between statements and loop headers. A classic loop
requires a literal semicolon. The right operand of `of` is one expression,
while `in` accepts a sequence. Keep the synchronous `of` ambiguity local.

Check the loop child's field before classifying a header and track ambient
and export wrappers independently. Compare the initializer's outer operator
and chain of calls, accesses, parentheses, updates and awaits. The compiler
projection remains specific to resource declarations. Compare full CSTs
between parser revisions separately, including files with syntax errors.
