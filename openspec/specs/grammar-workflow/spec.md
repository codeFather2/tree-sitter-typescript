# grammar-workflow Specification

## Purpose

Define how contributors demonstrate that a TypeScript or TSX grammar change
parses real syntax, preserves the expected tree and meets its measurable goals.
The [contributor guide](../../../CONTRIBUTING.md) lists commands and fixtures.

## Requirements

### Requirement: OpenSpec change records

Contributors, including agents, SHALL use the OpenSpec spec-driven workflow for
grammar changes. Each change SHALL record the affected dialects, observable
behavior, verification tasks and their results under one change ID.

#### Scenario: A contributor starts a grammar change

- **WHEN** a contributor proposes a grammar change
- **THEN** the change includes a proposal, capability deltas, design where applicable and tasks
- **AND** the contributor records verification results before closing tasks and validates the change before archive

#### Scenario: A change affects language behavior

- **WHEN** accepted syntax, recovery or the intended CST changes
- **THEN** the contributor adds or modifies requirements in the `typescript-syntax` capability for TS and TSX
- **AND** normal archive applies the reviewed delta to the current specification

#### Scenario: An optimization has no lasting contract change

- **WHEN** a change targets a measurable parser property while preserving syntax and CSTs
- **AND** its measurement goal applies only to that change
- **THEN** an `ADDED` requirement in the change's `parser-performance` delta defines the metric, comparison and invariants
- **AND** the contributor validates the change and archives it with `--skip-specs`

### Requirement: Real syntax and corpus coverage

A syntax change SHALL include a corpus test for the affected construct and a
pinned-compiler check or matching Microsoft fixture in the intended TS or TSX
dialect. This also applies to inherited JavaScript and JSX syntax.

#### Scenario: A contributor adds a supported construct

- **WHEN** a PR adds a syntax form such as `import defer * as ns from "lib";`
- **THEN** the corpus records the expected tree and the compiler or fixture confirms the form in that dialect

#### Scenario: A fix rejects an invalid form

- **WHEN** a PR changes error recovery or rejects an input
- **THEN** the regression test records the expected error or recovery and includes the nearest valid form as a counterexample
- **AND** the contributor distinguishes syntax errors from diagnostics reported only during semantic checking

### Requirement: Base reproduction and counterexamples

Bug fixes SHALL reproduce the defect on the base revision. Ambiguous forms
SHALL have a counterexample that exercises the competing interpretation.

#### Scenario: A contextual keyword can also be a binding

- **WHEN** a fix changes how `import source wasm from "m";` is recognized
- **THEN** the base failure is recorded and `import source from "m";` still treats `source` as the binding

### Requirement: Dialect coverage

Changes to shared rules SHALL exercise both TS and TSX. A shared corpus case
SHALL declare both `:language(typescript)` and `:language(tsx)`. A dialect-specific
case SHALL declare only the matching marker.

#### Scenario: Both dialects have the same expected tree

- **WHEN** a shared import example has the same CST in TS and TSX
- **THEN** one corpus case with both markers runs once per dialect

#### Scenario: Angle brackets have dialect-specific meanings

- **WHEN** the expected interpretation of angle brackets depends on the dialect
- **THEN** each distinct expectation has a separate case
- **AND** a TS-only assertion such as `<A>b;` uses `:language(typescript)` and a JSX element such as `<A />` uses `:language(tsx)`

### Requirement: Public syntax trees

Syntax changes SHALL test the expected concrete syntax tree (CST) nodes and
relevant fields, document incompatible changes and update affected queries.

#### Scenario: A declaration previously parsed as an expression

- **WHEN** both versions accept a declaration but only the candidate exposes its intended role
- **THEN** a test distinguishes the declaration node and its fields from the former expression
- **AND** the PR describes the changed tree and updates any affected captures

### Requirement: Incremental equivalence

Changes to the scanner or ambiguous parsing SHALL compare an incremental
reparse using the edited previous tree with a fresh parse of the final text.

#### Scenario: An edit changes the role of a token

- **WHEN** an edit changes a binding into an import phase
- **THEN** the incremental and fresh parses produce identical CSTs, including fields and `hasError`

### Requirement: Reproducible ABI 15 parsers

Grammar changes SHALL regenerate both parsers with the locked CLI, preserve
language ABI 15, and include reproducible generated files.

#### Scenario: A reviewer regenerates the candidate

- **WHEN** the reviewer installs locked dependencies and runs `npm run generate` on the candidate
- **THEN** both parser sources declare language version 15
- **AND** the generated files match the candidate's committed `typescript/src` and `tsx/src` directories

### Requirement: Grammar checks and compiler baseline

Before a grammar PR, contributors SHALL run lint, corpus tests, Node tests,
focused differential tests and the full pinned Microsoft comparison. A project
maintainer SHALL explicitly approve each new disagreement before it enters the
baseline. The PR SHALL identify the affected cases and record or link the
maintainer's decision. For each resolved disagreement, the contributor SHALL
explain the removal and confirm the intended CST or error recovery with a test.

#### Scenario: The total stays constant while one case regresses

- **WHEN** one known disagreement disappears and another appears
- **THEN** the new disagreement requires explicit maintainer approval independently of the net count
- **AND** the PR explains the removed case and confirms its intended tree or recovery with a test

### Requirement: A/B evidence for non-functional work

Contributors SHALL include A/B results in the PR for non-functional changes or
optimizations affecting the generated parser, its speed, size or memory use.
Documentation-only and CI-only changes are exempt. The comparison SHALL use
identical inputs for A and B. The PR SHALL identify both revisions, environment,
tool versions, inputs, commands, units and measured values. It SHALL report
relative change as a percentage when A is nonzero and absolute change in the
original units when A is zero.

#### Scenario: Timing or memory is measured

- **WHEN** a PR measures a variable metric
- **THEN** each variant runs at least five measured repetitions after warm-up
- **AND** the PR reports both medians and the change between them

#### Scenario: The metric is deterministic

- **WHEN** the change targets a deterministic value such as the generated parser size
- **THEN** one comparable observation per variant is sufficient

#### Scenario: The base value is zero

- **WHEN** a metric changes from zero bytes to eight bytes
- **THEN** the PR reports an increase of eight bytes and omits the percentage

#### Scenario: The PR also changes syntax

- **WHEN** an optimization changes the accepted syntax or the intended tree
- **THEN** the PR supplies both A/B results and the applicable syntax evidence

#### Scenario: Only documentation or CI changes

- **WHEN** a PR edits only documentation, workflow instructions or CI configuration
- **THEN** no parser benchmark is required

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
