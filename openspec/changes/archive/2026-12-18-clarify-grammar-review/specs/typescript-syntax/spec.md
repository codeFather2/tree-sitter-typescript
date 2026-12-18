## ADDED Requirements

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
