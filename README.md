# tree-sitter-typescript

TypeScript and TSX grammars for [tree-sitter][]. This fork of
[tree-sitter/tree-sitter-typescript](https://github.com/tree-sitter/tree-sitter-typescript)
tracks the Microsoft TypeScript compiler. Both parsers currently target **language ABI 15**.
The registry packages published by upstream do not include this branch's changes.

Use a runtime that accepts language ABI 15. The Node.js tests use
`tree-sitter` 0.25.1 and the parsers are generated with `tree-sitter-cli` 0.26.6.
Consumers using a runtime capped at ABI 14 must upgrade before loading this branch.
The JavaScript base grammar stays at 0.23.1 as a development dependency.
The npm override covers its optional peer because generation only reads its grammar.

## Release builds

Each native archive contains the TypeScript and TSX shared libraries, their C
headers and the MIT license. Load the libraries with a Tree-sitter runtime that
supports ABI 15. The exported functions are `tree_sitter_typescript` and
`tree_sitter_tsx`.

| Platform | Architectures | Libraries | Archive |
| --- | --- | --- | --- |
| Linux (glibc 2.17+) | x64, arm64 | `.so` | `.tar.gz` |
| Windows | x64, arm64 | `.dll` | `.zip` |
| macOS | x64, arm64 | `.dylib` | `.tar.gz` |

The release also includes two WebAssembly modules and a `-source.tar.gz` archive
with the generated C parsers. Download `SHA256SUMS` alongside the assets and
run `sha256sum -c SHA256SUMS --ignore-missing` with GNU coreutils to verify them.

The [release workflow](.github/workflows/release.yml) cross-compiles on Linux.
A manual run produces a downloadable `release-assets` artifact. Pushing a tag
creates a GitHub Release. Neither path publishes to package registries.
To build locally from a clean checkout, install Zig 0.14.0, LLVM tools, zip,
tar and GNU coreutils, then run `npm ci` and `bash scripts/build-release.sh preview`.
Use a fresh output name for each build under `dist/`.

## Module syntax

The grammars support deferred and source imports, type-only star exports,
re-export attributes and attribute types in ambient module declarations.

```ts
import defer * as feature from "./feature.js";
import source plugin from "./plugin.wasm";
const loaded = await import.source("./other.wasm");
export type * as Types from "./types";
export { default as data } from "./data.json" with { type: "json" };
declare module "*.data" with { type: "json" | "json5" } {}
```

The optional `phase` field on an `import_statement` distinguishes a phase keyword
from a default binding such as `import source from "pkg"`. Dynamic phase imports
use a `call_expression` whose `function` is an `import_phase_expression` with a
`phase` field. In ambient modules, `attributes` contains an `object_type`.

## Resource declarations

Both dialects expose `using` and `await using` as `using_declaration`.
For example, `await using file = await open();` has an `await` field for
disposal and an `await_expression` in the declarator's `value` field.
In a classic `for` loop the declaration is the `initializer`. In a `for…of`
loop it is the `left` field of `for_in_statement`. The loop's own `await`
token remains separate.

**CST migration.** Queries that treated resource declarations as assignments,
sequences or await expressions should match the new node. To capture each
simple binding and its optional type and initializer, use

```scheme
(using_declaration
  (variable_declarator
    name: (identifier) @binding
    type: (type_annotation)? @type
    value: (_)? @initializer))
```

Ordinary calls and indexed assignments such as `using();` and `using[i] = v;`
keep their expression trees. The parser follows TypeScript's syntax phase.
For example, `using x;` parses as a declaration even though the compiler
reports a missing initializer during checking. The [resource corpus](test/corpus/resources.txt)
shows both accepted forms and error recovery.

## Development

Start with the [contributor guide](CONTRIBUTING.md) and [agent instructions](AGENTS.md).
The [OpenSpec workflow](openspec/specs/grammar-workflow/spec.md) defines the
review requirements. Record language behavior in [typescript-syntax](openspec/specs/typescript-syntax/spec.md).
Syntax changes need a corpus test and a pinned compiler check or matching
Microsoft fixture, including for JS and JSX. Non-functional changes and
optimizations affecting the generated parser, its speed, size or memory use
need [A/B measurements](CONTRIBUTING.md#ab-measurements) in the PR.
Documentation-only and CI-only changes are exempt.

The [test asset index](CONTRIBUTING.md#test-assets) links the expected syntax
trees, focused examples, Microsoft fixtures and known disagreements.
The [verification checklist](CONTRIBUTING.md#verification) covers the full
compiler comparison and ABI checks.

Use Node.js 22, npm, Python and a C/C++ toolchain. From the repository root run

```sh
npm ci
npm run test:corpus
npm test
npm run test:differential
```

After changing [the shared grammar](common/define-grammar.js), run `npm run generate`
and `npm run build:node` before testing. Commit both dialects' generated sources.

## Node.js bindings

Because TSX and TypeScript are actually two different dialects, this module defines two grammars. Require them as follows:

```js
require("tree-sitter-typescript").typescript; // TypeScript grammar
require("tree-sitter-typescript").tsx; // TSX grammar
```

For Javascript files with [flow] type annotations you can use the `tsx` parser.

[tree-sitter]: https://github.com/tree-sitter/tree-sitter
[flow]: https://flow.org/en/

## References

- [TypeScript compiler and tests, v7.1.2](https://github.com/microsoft/TypeScript/tree/v7.1.2/tsc)
- [TypeScript 5.9 release notes](https://devblogs.microsoft.com/typescript/announcing-typescript-5-9/)
- [TypeScript 7.1 release notes](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/)
