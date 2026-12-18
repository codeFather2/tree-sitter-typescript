# Differential syntax tests

See the [grammar workflow](../../CONTRIBUTING.md) for the complete review
process and a [single-file example](../../CONTRIBUTING.md#reproduce-and-test-a-change).
Run `npm run test:differential` from the repository root after building the Node
bindings. Each [module example](modules.mjs) and
[resource example](resource-cases.mjs) runs independently as TS and TSX.
The compiler must agree with the example's expected result, and Tree-sitter
must agree with the compiler. JSX initializers have separate TS and TSX
expectations.

## Compare resource declarations

For every file both parsers accept, the [structural check](resources.mjs)
compares TypeScript resource lists with Tree-sitter `using_declaration` nodes.
It checks declaration context, disposal mode, ordered bindings and the spans
of names, types and values. It checks the anonymous resource keywords, loop
roles, combined export and ambient wrappers, and the initializer's outer
shape. Follow the operand or callee through `await`, calls, construction,
property and index access, non-null assertions, parentheses and postfix
updates. At a binary expression compare the operator. Other unmapped shapes
share a fallback category. This projection does not compare the entire AST.
Ranges use UTF-16 offsets and exclude trailing
semicolons. A missing, extra or changed list fails the run independently of
the syntax baseline. Files with no resource declarations guard against false
positives. Recovery trees are checked in the [corpus](../corpus/resources.txt).

To keep the same files and lists across two revisions, run the following
after setting `cases` as shown below. Use the same comparison code for both
parsers. The first command writes identities even if the old parser fails
the structural checks. Inspect stderr and the exit status before using the
file. The second command also checks newly accepted files.

```sh
node test/differential/run.mjs --list-resources --baseline test/differential/microsoft.txt \
  "$cases/compiler" "$cases/conformance" > /tmp/ts-resource-lists.txt
node test/differential/run.mjs --require-resources /tmp/ts-resource-lists.txt \
  --baseline test/differential/microsoft.txt "$cases/compiler" "$cases/conformance"
```

Each line identifies a list by extension, virtual path and `start:end`.
Losing a required list fails the check even if its file now has syntax errors.

## Compare the Microsoft corpus

Use the [compiler](https://github.com/microsoft/TypeScript/tree/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases/compiler)
and [conformance](https://github.com/microsoft/TypeScript/tree/715a8bf8d11b6ffac48be74167ea8caefa09e7a7/tsc/testdata/tests/cases/conformance)
fixtures at the revision pinned in the
[compatibility workflow](../../.github/workflows/differential.yml).
Run the clone and sparse checkout once from the repository root.

```sh
git clone --branch v7.1.2 --depth 1 --filter=blob:none --sparse \
  https://github.com/microsoft/TypeScript.git examples/TypeScript
git -C examples/TypeScript sparse-checkout set tsc/testdata/tests/cases/compiler tsc/testdata/tests/cases/conformance
revision=$(node -p "require('typescript/package.json').gitHead")
test "$(git -C examples/TypeScript rev-parse HEAD)" = "$revision" || exit 1
cases=examples/TypeScript/tsc/testdata/tests/cases
npm run test:differential -- --baseline test/differential/microsoft.txt "$cases/compiler" "$cases/conformance"
```

The runner reads TS, TSX, MTS, CTS and declaration files. It splits Microsoft
fixtures on `// @filename:` directives and writes each virtual source under a
synthetic name in a temporary directory. It ignores other harness directives,
uses ESNext with JSX preserved and disables library loading and dependency
resolution. Files are parsed independently of their original projects.

[The baseline](microsoft.txt) records the compiler version, total files,
number of files with syntactic diagnostics, and one line per disagreement.
CI fails on any change, including the disappearance of a known difference.
Use the same command without `--baseline test/differential/microsoft.txt` to
print all differences. That mode exits with status 1 when differences exist.
Review the changed cases by path and direction. Explain each removal in the
PR and link a test confirming the intended tree or recovery. A project maintainer
must explicitly approve each new disagreement before it enters the baseline,
even when the count improves. Record or link the decision in the PR.

| Label | Meaning |
| --- | --- |
| `onlyCompiler` | TypeScript reported no syntactic diagnostics. Tree-sitter produced an error or missing node. |
| `onlyTreeSitter` | Tree-sitter parsed the file without errors. TypeScript reported a syntactic diagnostic. |

The baseline counts measure agreement on syntax errors. Some Microsoft tests deliberately
contain invalid code. For example, TypeScript rejects named deferred imports
during semantic checking, while the grammar rejects them during parsing.
The grammar also accepts legacy import assertions for existing projects.
Use the [corpus tests](../corpus/modules.txt) for tree structure and the
[Node tests](../../bindings/node/modules_test.js) for phase fields, queries and edits.

## Compare CSTs across revisions

Changes to shared grammar rules or scanners require this check in addition
to the compiler comparison. Use the same Node installation and the pinned
`cases` directory above. Set `base` to the reviewed base commit (for a PR,
the merge base with its target branch). Build both revisions from clean
committed sources and run the candidate's comparison tool from its root.
After `npm ci`, build the candidate first. Reuse its locked build dependencies
for the base in a temporary subdirectory. This works even for older revisions
without a `build:node` script. Rebuilding the candidate clears `build/`, so
save the report before the next rebuild.

```sh
base=$(git merge-base HEAD origin/master)
git rev-parse "$base" HEAD
node --version
node -p "require('tree-sitter/package.json').version"
npm run build:node || exit 1
snapshot=$(mktemp -d "$PWD/build/cst-base.XXXXXX")
git archive "$base" -- binding.gyp bindings/node common typescript/src tsx/src | tar -xf - -C "$snapshot"
npm run build:node -- --directory="$snapshot" || exit 1
npm run --silent test:cst -- --base "$snapshot" \
  "$cases/compiler" "$cases/conformance" > build/cst-changes.jsonl
```

The [runner](compare-cst.mjs) loads both local release bindings in the same
Tree-sitter runtime. It uses the [same virtual sources](sources.mjs) and
dialect selection as the compiler check, including files with syntax errors.
It walks ordered children, comparing depth, node type, named and missing
flags, fields and UTF-16 ranges, including comments and anonymous tokens.
The same input and ranges imply identical token text. It checks `hasError`
and reports the first difference per changed virtual path, including the
parent and error status on both sides.

Exit 0 means identical trees. Exit 1 with a complete `CST` summary means
differences need review. A missing summary, empty input or load failure
invalidates the run. Check the file count against the compiler comparison.
Link the report or list the changed paths and explain each category of
change in the PR. Inspect the full trees for those paths and add tests for
unexpected changes. Do not copy tree differences into `microsoft.txt`.
