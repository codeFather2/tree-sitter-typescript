# Differential syntax tests

See the [grammar workflow](../../CONTRIBUTING.md) for the complete review
process and a [single-file example](../../CONTRIBUTING.md#reproduce-and-test-a-change).
Run `npm run test:differential` from the repository root after building the Node
bindings. Each [module example](modules.mjs) runs independently as TS and TSX.
The compiler must agree with the example's expected result, and Tree-sitter
must agree with the compiler.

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

These counts measure agreement on syntax. Some Microsoft tests deliberately
contain invalid code. For example, TypeScript rejects named deferred imports
during semantic checking, while the grammar rejects them during parsing.
The grammar also accepts legacy import assertions for existing projects.
Use the [corpus tests](../corpus/modules.txt) for tree structure and the
[Node tests](../../bindings/node/modules_test.js) for phase fields, queries and edits.
