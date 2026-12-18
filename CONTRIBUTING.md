# Developing the TypeScript and TSX grammars

The [OpenSpec requirements](openspec/specs/grammar-workflow/spec.md) apply to
grammar work by humans and agents. For a syntax change, show a corpus tree and
evidence of real TypeScript or TSX syntax, including inherited JS or JSX. For a
non-functional change or optimization, put a measured A/B comparison in the PR.
A change that does both needs both.

## Test assets

| What you need | Where to look |
| --- | --- |
| Expected concrete syntax trees (CSTs) | [Declarations](test/corpus/declarations.txt), [expressions and JSX](test/corpus/expressions.txt), [functions](test/corpus/functions.txt), [modules](test/corpus/modules.txt), [types](test/corpus/types.txt) |
| Focused valid and invalid examples | [Module cases](test/differential/modules.mjs) and [comparison runner](test/differential/run.mjs) |
| Microsoft TypeScript 7.1.2 inputs | [Compiler](https://github.com/microsoft/TypeScript/tree/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases/compiler) and [conformance](https://github.com/microsoft/TypeScript/tree/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases/conformance) fixtures, [local checkout instructions](test/differential/README.md#compare-the-microsoft-corpus) |
| Known disagreements | [Baseline](test/differential/microsoft.txt) and [how to read it](test/differential/README.md) |
| Named fields, queries and edits | [Node regression tests](bindings/node/modules_test.js), [queries](queries/), [TS schema](typescript/src/node-types.json) and [TSX schema](tsx/src/node-types.json) |
| Sample input for parse timing | [TypeScript source](examples/parser.ts). Add a fixed TSX or workload-specific input when relevant. |

## Start an OpenSpec change

Use Node.js 22, npm, Python and a C/C++ toolchain. Run `npm ci` at the repository
root. The lockfile supplies TypeScript, the Tree-sitter CLI and the JS grammar.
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
  an existing one. Put syntax behavior in the relevant language capability.
  The `grammar-workflow` capability covers contribution rules.
- **design.md** explains the parsing choice, conflicts, scanner state, tree
  compatibility and measurement strategy where applicable.
- **tasks.md** links the implementation and verification steps. Mark each task
  complete when its evidence is available.

A small delta for a syntax change might read as follows.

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

## Reproduce and test a change

1. Reproduce the defect on the base revision. Reduce a Microsoft fixture to the
   smallest independent example. Record the fixture path and any virtual file
   name following `@filename`. Preserve whitespace that affects parsing.
2. Check the example with the pinned compiler. For a supported form confirm
   **zero syntactic diagnostics**. For a rejection or recovery case identify
   the syntax boundary. A type error, unresolved import or later grammar check
   alone does not establish a syntax error.
3. Add a named corpus example with the expected CST. Test the competing
   interpretation for ambiguous syntax. Use both language markers if the
   expectation is shared. Write separate cases if the trees differ.
4. Edit [shared rules](common/define-grammar.js), the appropriate dialect entry
   point or [scanner](common/scanner.h). Regenerate and rebuild before checking
   the change. Review the expected tree instead of accepting bulk snapshot edits.
5. Check affected fields and captures in Node tests. For scanner or ambiguity
   changes, edit the original tree, parse with that tree, and compare the result
   to a fresh parse of the final text, including error status and relevant fields.
   Document any incompatible CST changes and update affected queries.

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
direction and virtual file. Confirm the intended tree for a resolved case and
remove that entry with the fix. Obtain separate approval for new disagreements,
even when the total falls. Repeat the check against the reviewed baseline.
The runner compares acceptance. For example, a declaration parsed as an
assignment can pass this check and still have the wrong CST.

Include the generated changes under `typescript/src` and `tsx/src`. After staging
the intended output or from a clean candidate checkout, verify regeneration.

```sh
npm run generate
git diff --exit-code -- typescript/src tsx/src
git status --short --untracked-files=all -- typescript/src tsx/src
for dialect in typescript tsx; do
  grep -qx '#define LANGUAGE_VERSION 15' "$dialect/src/parser.c" || exit 1
done
```

Expect no unstaged differences or untracked generated files. Review staged
changes separately, especially both `node-types.json` files.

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
`100 × (B − A) / A` and whether the change is beneficial. If A is zero, report
the absolute difference. Use an edit workload for incremental performance.

## Review and archive

Summarize evidence in the [PR template](.github/pull_request_template.md).
Update tasks, validate the change and resolve any remaining review items.
After implementation and verification, archive the completed change and review
the resulting updates to `openspec/specs/`. For a new capability, fill in the
generated Purpose section before the final validation.

```sh
openspec status --change "$change"
openspec validate "$change" --strict --no-interactive
openspec archive "$change"
# Review the updated specs and complete any new Purpose section.
openspec validate --all --strict --no-interactive
```
