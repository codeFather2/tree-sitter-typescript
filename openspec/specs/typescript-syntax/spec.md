# typescript-syntax Specification

## Purpose

Record the observable syntax and CST behavior of the TypeScript and TSX
parsers, including inherited JS and JSX. Coverage grows with each change.
The [module corpus](../../../test/corpus/modules.txt) and
[Node tests](../../../bindings/node/modules_test.js) exercise the import rules below.

## Requirements

### Requirement: Source import phases and contextual bindings

In TS and TSX, the parser SHALL distinguish the `source` import phase from a
default binding named `source` and preserve the module specifier in the
`source` field of the `import_statement`.

#### Scenario: An explicit source phase precedes the binding

- **WHEN** the input is `import source wasm from "pkg";`
- **THEN** the `import_statement` has a `phase` field containing `source`
- **AND** the `import_clause` contains the binding `wasm`

#### Scenario: Source is the default binding

- **WHEN** the input is `import source from "pkg";`
- **THEN** the `import_statement` has no `phase` field
- **AND** the `import_clause` contains the binding `source`
