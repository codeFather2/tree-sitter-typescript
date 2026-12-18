# Differential syntax tests

Run `npm run test:differential` from the repository root after building the Node
bindings. Each [module example](modules.mjs) runs independently as TS and TSX.
The compiler must agree with the example's expected result, and Tree-sitter
must agree with the compiler.

## Compare the Microsoft corpus

Use the same revision as the installed compiler and the
[compatibility workflow](../../.github/workflows/differential.yml).

```sh
git clone --branch v7.1.2 --depth 1 --filter=blob:none --sparse \
  https://github.com/microsoft/TypeScript.git examples/TypeScript
git -C examples/TypeScript sparse-checkout set tsc/testdata/tests/cases/compiler tsc/testdata/tests/cases/conformance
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
Review the changed cases and update the baseline alongside the grammar.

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
