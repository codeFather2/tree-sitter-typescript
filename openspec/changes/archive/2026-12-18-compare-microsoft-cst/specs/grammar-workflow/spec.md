## ADDED Requirements

### Requirement: Microsoft CST comparison for shared changes

Contributors SHALL compare base and candidate CSTs whenever shared grammar
rules or the scanner change. Follow the `test:differential` and `test:cst`
instructions in `test/differential/README.md`.
Use the same pinned Microsoft `compiler` and `conformance` virtual sources,
dialects and runtime for both revisions. Include recovery trees. Compare child
order, named and anonymous nodes, field names, comments, source ranges,
missing nodes and error status. Record revisions, tool versions, commands,
coverage, changed paths and an explanation for every kind of change in the PR
or linked evidence. Investigate unexpected differences and add regression
tests before merging. The compiler acceptance check remains mandatory.

#### Scenario: Both versions accept an expression

- **WHEN** a shared rule changes the nesting of `await x++` without a syntax error
- **THEN** the comparison identifies the file and changed subtree
- **AND** the contributor verifies the expected nesting with a compiler example and a CST test

#### Scenario: A scanner change moves comments

- **WHEN** only the attachment of a comment changes
- **THEN** the report includes the affected virtual file and the PR explains the change

#### Scenario: A file changes error status

- **WHEN** one revision produces an error and the other accepts the same input
- **THEN** the report records the transition and the contributor also reviews the compiler baseline
