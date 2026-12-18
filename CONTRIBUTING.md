# Developing the TypeScript and TSX grammars

The [OpenSpec requirements](openspec/specs/grammar-workflow/spec.md) apply to
grammar work by humans and agents. For a syntax change, show a corpus tree and
a pinned-compiler check or matching Microsoft fixture in the intended dialect,
including inherited JS or JSX. For non-functional changes and optimizations
affecting the generated parser, its speed, size or memory use, include A/B
results in the PR. Documentation-only and CI-only changes are exempt. Mixed
changes need both kinds of evidence.

## Test assets

| What you need | Where to look |
| --- | --- |
| Expected concrete syntax trees (CSTs) | [Declarations](test/corpus/declarations.txt), [resources](test/corpus/resources.txt), [expressions and JSX](test/corpus/expressions.txt), [functions](test/corpus/functions.txt), [modules](test/corpus/modules.txt), [types](test/corpus/types.txt) |
| Focused valid and invalid examples | [Module cases](test/differential/modules.mjs), [resource cases](test/differential/resource-cases.mjs) and [comparison runner](test/differential/run.mjs) |
| Microsoft TypeScript 7.1.2 inputs | [Compiler](https://github.com/microsoft/TypeScript/tree/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases/compiler) and [conformance](https://github.com/microsoft/TypeScript/tree/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases/conformance) fixtures, [local checkout instructions](test/differential/README.md#compare-the-microsoft-corpus) |
| Known disagreements | [Baseline](test/differential/microsoft.txt) and [how to read it](test/differential/README.md) |
| Named fields, queries and edits | [Node regression tests](bindings/node/modules_test.js), [queries](queries/), [TS schema](typescript/src/node-types.json) and [TSX schema](tsx/src/node-types.json) |
| Sample input for parse timing | [TypeScript source](examples/parser.ts). Add a fixed TSX or workload-specific input when relevant. |

## Start an OpenSpec change

Use Node.js 22 to match the [compatibility workflow](.github/workflows/differential.yml).
Install npm, Python and a C/C++ toolchain. Run `npm ci` at the repository root.
The lockfile supplies TypeScript, the Tree-sitter CLI and the JS grammar.
Use the [OpenSpec CLI](https://github.com/Fission-AI/OpenSpec) with the checked-in
[configuration](openspec/config.yaml). These commands were tested with OpenSpec
1.1.1. With no global installation, substitute
`npx --yes @fission-ai/openspec@1.1.1` for `openspec`.

```sh
openspec list
openspec list --specs
git rev-parse HEAD
```

Continue the relevant active change if one exists. For a new change, choose a
descriptive ID. The following example illustrates a future fix.

```sh
change=fix-static-accessor
openspec new change "$change"
openspec status --change "$change"
openspec instructions proposal --change "$change"
```

Write the artifacts under `openspec/changes/<change-id>/`. Ask for
`openspec instructions specs --change "$change"`, then repeat for `design`
and `tasks`. Follow the dependencies shown by `openspec status`.

- **proposal.md** records the base behavior, target dialects, affected capabilities and impact.
- **specs/<capability>/spec.md** describes observable changes. Use `ADDED` for
  new requirements and the complete revised requirement under `MODIFIED` for
  an existing one. Use [typescript-syntax](openspec/specs/typescript-syntax/spec.md)
  for TS and TSX behavior, including inherited JS and JSX. Use `grammar-workflow`
  for contribution rules.
- **design.md** explains decisions where applicable, such as parsing conflicts,
  scanner state or measurement strategy. OpenSpec 1.1.1 lists design as a
  dependency of tasks. If no design decision is needed, a short note explaining
  why suffices to unblock that step.
- **tasks.md** lists implementation and verification steps. Before checking
  off a verification task, record the versions and outcome or link the results.

For example, a future fix could add the following delta in
`openspec/changes/fix-static-accessor/specs/typescript-syntax/spec.md`.

```md
## ADDED Requirements

### Requirement: Static auto-accessors

The parser SHALL distinguish a static auto-accessor from a method named accessor.

#### Scenario: An auto-accessor has an initializer

- **WHEN** TS or TSX contains `class C { static accessor x = 1 }`
- **THEN** the class contains a `public_field_definition` with name `x` and value `1`

#### Scenario: Accessor is a method name

- **WHEN** TS or TSX contains `class C { static accessor() {} }`
- **THEN** the class contains a `method_definition` named `accessor`
```

### Pure optimizations

OpenSpec 1.1.1 requires a delta for strict change validation. If syntax and
CSTs stay the same, describe a measurable parser property in
`openspec/changes/<change-id>/specs/parser-performance/spec.md`. For a one-off
goal, use a change-local `ADDED` requirement with the comparison and invariants.
For example, a table-size optimization could use the following delta.

```md
## ADDED Requirements

### Requirement: Compare parser source size for this change

The candidate SHALL reduce total generated parser bytes while preserving accepted inputs and CSTs.

#### Scenario: Regenerate both dialects

- **WHEN** the base and candidate regenerate TS and TSX with the locked CLI and ABI 15
- **THEN** the combined byte count of the two parser.c files decreases
- **AND** corpus trees and compiler baseline entries remain unchanged
```

Keep actual measurements in the PR. For a permanent performance contract use
normal archive. If a change also modifies syntax, include the language delta
and keep temporary measurement goals in the proposal and tasks.

## Reproduce and test a change

1. Reproduce the defect on the base revision. Reduce a Microsoft fixture to the
   smallest independent example. Record the fixture path and any virtual file
   name following `@filename`. Preserve whitespace that affects parsing.
2. Check the example with the pinned compiler. For a supported form confirm
   **zero syntactic diagnostics**. For rejection or recovery include the
   nearest valid form as a counterexample. A type error, unresolved import or later grammar check
   alone does not establish a syntax error.
3. Add a named corpus example with the expected CST. Test the competing
   interpretation for ambiguous syntax. Every shared case requires both
   `:language(typescript)` and `:language(tsx)`. For different expectations
   write separate cases with just the matching marker. For example, `<A>b;`
   is a TS assertion and `<A />` is TSX. An unmarked case runs only once,
   using the active grammar, which can depend on test order.
   Some [historical corpus cases](openspec/changes/archive/2026-12-18-clarify-grammar-review/tasks.md#existing-corpus-limitations)
   pass Tree-sitter tests despite syntax errors in the pinned compiler.
4. Edit [shared rules](common/define-grammar.js), the appropriate dialect entry
   point or [scanner](common/scanner.h). Regenerate and rebuild before checking
   the change. Review the expected tree instead of accepting bulk snapshot edits.
5. Check affected fields and captures in Node tests. For scanner or ambiguity
   changes, call `oldTree.edit(edit)`, then compare `parser.parse(finalText, oldTree)`
   with `parser.parse(finalText)`. The resulting CSTs must match, including
   anonymous tokens, field names and `hasError`. Object identity is irrelevant.
   Document any incompatible CST changes and update affected queries.

**Why both markers matter.** With this repository's [grammar configuration](tree-sitter.json),
Tree-sitter CLI 0.26.6 [starts with TypeScript](https://github.com/tree-sitter/tree-sitter/blob/v0.26.6/crates/cli/src/main.rs#L1303-L1321).
After a case it [resets to the first language by name](https://github.com/tree-sitter/tree-sitter/blob/v0.26.6/crates/cli/src/test.rs#L1057-L1060).
That is `flow`, which loads the TSX parser here. An unmarked assertion such
as `<A>b;` can therefore pass alone and fail after another case. Explicit
markers make each test independent of the run order.

For example, the following commands exercise the syntax in Microsoft's
[deferred namespace import fixture](https://github.com/microsoft/TypeScript/blob/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases/conformance/importDefer/importDeferNamespace.ts).
Replace the snippet with your own example. Use the matching file extension for
dialect-specific syntax. A successful comparison can also mean both sides
rejected the file, so inspect `compilerErrors` and the printed trees.

```sh
probe=$(mktemp -d)
printf '%s\n' 'import defer * as ns from "lib";' > "$probe/input.ts"
cp "$probe/input.ts" "$probe/input.tsx"
npm run test:differential -- "$probe"
node_modules/.bin/tree-sitter parse "$probe/input.ts" "$probe/input.tsx"
```

Here is the corresponding [Tree-sitter corpus format](https://tree-sitter.github.io/tree-sitter/creating-parsers/5-writing-tests.html).
In this example the anonymous phase token is checked separately by the
[Node tests](bindings/node/modules_test.js).

```text
======================
Shared import binding
:language(typescript)
:language(tsx)
======================

import defer * as ns from "lib";

---

(program
  (import_statement
    (import_clause
      (namespace_import
        (identifier)))
    source: (string
      (string_fragment))))
```

Run a focused test with `npm run test:corpus -- --include 'Shared import binding' --show-fields`
after adding the example. Confirm the expected test names and run count.

## Verification

Run the following before a grammar PR. Branch CI is manual. For the last command,
first obtain the [two Microsoft fixture directories](test/differential/README.md#compare-the-microsoft-corpus).

```sh
npm run generate
npm run build:node
npm run lint
npm run test:corpus
npm test
npm run test:differential
cases=examples/TypeScript/tsc/testdata/tests/cases
npm run test:differential -- --baseline test/differential/microsoft.txt "$cases/compiler" "$cases/conformance"
```

The baseline check prints added and removed entries. Review each path,
direction and virtual file. Explain each removal and link a test confirming
the intended tree or recovery. A project maintainer must explicitly approve
each new disagreement before it enters the baseline, even when the total falls.
Record or link the decision and the affected paths in the PR. Repeat the
check against the reviewed baseline.
The runner compares acceptance and [resource declaration structure](test/differential/README.md#compare-resource-declarations).

For **any change to shared rules or the scanner**, also run the
[base-to-candidate CST comparison](test/differential/README.md#compare-csts-across-revisions)
on both Microsoft suites. Include recovery trees and files accepted by both
parsers. Record revisions, tool versions, commands, total coverage and changed
virtual paths in the PR or linked evidence. Explain every kind of change,
including comment movement and range changes. Investigate unexpected changes
and cover them with regression tests before merging. An unchanged acceptance
baseline alone cannot detect a change in operator precedence.

Commit the generated changes under `typescript/src` and `tsx/src`. From a clean
checkout of the candidate, compare regenerated files with that commit.

```sh
npm run generate
git diff --exit-code HEAD -- typescript/src tsx/src
test -z "$(git ls-files --others --exclude-standard -- typescript/src tsx/src)" || exit 1
for dialect in typescript tsx; do
  grep -qx '#define LANGUAGE_VERSION 15' "$dialect/src/parser.c" || exit 1
done
```

Expect no differences from the committed files or new untracked generated
files. Review both `node-types.json` files against the base revision.

## A/B measurements

Use A for the base revision and B for the candidate. Keep the hardware,
OS, toolchain, build flags and input bytes identical. Record both revisions,
environment, versions, input names or hashes, commands and metric units in the
[PR](.github/pull_request_template.md). For an optimization, verify that both
versions perform the same work and check for parse errors.

For example, run the following in each checkout after installing dependencies
and generating the parser. Build once outside the timed samples. The first
parse below is a warm-up. Measure the CLI's reported parse time.

```sh
export XDG_CACHE_HOME="$PWD/build/benchmark-cache"
cli=node_modules/.bin/tree-sitter
"$cli" parse -r -q -t examples/parser.ts
for run in 1 2 3 4 5; do
  "$cli" parse -q -t examples/parser.ts
done
```

For timing and other variable metrics, report the median of at least five
measured runs per variant after warm-up. Alternate A and B when possible.
For deterministic metrics, one comparison per variant suffices, for example
`wc -c typescript/src/parser.c tsx/src/parser.c` for source size. Report
`100 × (B − A) / A` only for nonzero A. When A is zero, report `B − A` in
the original units instead. State whether the change is beneficial. Use an
edit workload for incremental performance.

## Review and archive

Summarize evidence in the [PR template](.github/pull_request_template.md).
Record the environment and results in the current change's tasks. For later
corrections or reruns, reference the earlier change in a new record and leave
the archived files intact. Resolve review items and validate before archiving.

```sh
openspec status --change "$change"
openspec validate "$change" --strict --no-interactive
```

- For permanent requirements, including all syntax changes, run
  `openspec archive "$change"`. Review `openspec/specs/` and complete the
  generated Purpose section for any new capability. Check the blank lines
  around `## Requirements` after archiving.
- Only when **all** deltas are temporary measurement goals, run
  `openspec archive "$change" --skip-specs`. This preserves the experiment
  in the archive without updating current requirements.

Finish with `openspec validate --all --strict --no-interactive`.
