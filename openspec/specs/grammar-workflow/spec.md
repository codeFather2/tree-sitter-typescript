# grammar-workflow Specification

## Purpose

Define how contributors demonstrate that a TypeScript or TSX grammar change
parses real syntax, preserves the expected tree and meets its measurable goals.
The [contributor guide](../../../CONTRIBUTING.md) provides the commands and fixtures.

## Requirements

### Requirement: OpenSpec change records

Grammar changes SHALL use the OpenSpec spec-driven workflow. Each change SHALL
describe the affected dialects, observable behavior and verification tasks.

#### Scenario: An agent starts a grammar change

- **WHEN** an agent proposes a syntax change or optimization
- **THEN** the change records its proposal, capability deltas, design and tasks under one change ID
- **AND** the agent validates the change before archiving the completed work

### Requirement: Real syntax and corpus coverage

A syntax change SHALL include a corpus test for the affected construct and
evidence of the intended behavior in the matching TypeScript or TSX dialect.
This also applies to inherited JavaScript and JSX syntax.

#### Scenario: A contributor adds a supported construct

- **WHEN** a PR adds a syntax form such as `import defer * as ns from "lib";`
- **THEN** a corpus example records the expected tree
- **AND** a compiler check or a matching Microsoft fixture supports the example in that dialect

#### Scenario: A fix rejects an invalid form

- **WHEN** a PR changes error recovery or rejects an input
- **THEN** the regression case records the expected error or recovery and identifies the valid syntax boundary
- **AND** a diagnostic reported only during semantic checking is distinguished from a syntax error

### Requirement: Base reproduction and counterexamples

Bug fixes SHALL reproduce the defect on the base revision. Ambiguous forms
SHALL have a counterexample that exercises the competing interpretation.

#### Scenario: A contextual keyword can also be a binding

- **WHEN** a fix changes how `import source wasm from "m";` is recognized
- **THEN** the base failure is recorded and `import source from "m";` still treats `source` as the binding

### Requirement: Dialect coverage

Changes to shared rules SHALL exercise both TS and TSX. Dialect-specific
examples SHALL explicitly select the intended dialect.

#### Scenario: Angle brackets have different meanings

- **WHEN** a rule changes the interpretation of angle brackets in both dialects
- **THEN** the tests check TS and TSX independently, including any expected difference
- **AND** a TSX-only corpus case uses `:language(tsx)`

### Requirement: Public syntax trees

Syntax changes SHALL test the expected concrete syntax tree (CST) nodes and
relevant fields, document incompatible changes and update affected queries.

#### Scenario: A declaration previously parsed as an expression

- **WHEN** both versions accept a declaration but only the candidate exposes its intended role
- **THEN** a test distinguishes the declaration node and its fields from the former expression
- **AND** the PR describes the changed tree and updates any affected captures

### Requirement: Incremental equivalence

Changes to the scanner or ambiguous parsing SHALL compare a tree after an edit
with a fresh parse of the same final text.

#### Scenario: An edit changes the role of a token

- **WHEN** an edit changes a binding into an import phase
- **THEN** the incremental parse and fresh parse agree on the tree, affected fields and error status

### Requirement: Reproducible ABI 15 parsers

Grammar changes SHALL regenerate both parsers with the locked CLI, preserve
language ABI 15, and include reproducible generated files.

#### Scenario: A reviewer regenerates the candidate

- **WHEN** the reviewer installs locked dependencies and runs `npm run generate` on the candidate
- **THEN** both parser sources declare language version 15 and the generated directories are unchanged

### Requirement: Grammar checks and compiler baseline

Before a grammar PR, contributors SHALL run lint, corpus tests, Node tests,
focused differential tests and the full pinned Microsoft comparison. Any new
disagreement SHALL receive separate approval before being accepted into the baseline.

#### Scenario: The total stays constant while one case regresses

- **WHEN** one known disagreement disappears and another appears
- **THEN** the new disagreement is reported individually and requires separate approval
- **AND** a baseline update explains the removed case

### Requirement: A/B evidence for non-functional work

A non-functional grammar change or optimization SHALL include A/B results in
the PR. The comparison SHALL identify base and candidate revisions, environment,
tool versions, identical inputs, commands, units, values and percentage change.

#### Scenario: Timing or memory is measured

- **WHEN** a PR claims a change in a variable metric
- **THEN** both variants run after warm-up with at least five measured repetitions each
- **AND** the PR reports both medians and the relative change, or the absolute change if the base is zero

#### Scenario: The metric is deterministic

- **WHEN** the change targets a deterministic value such as the generated parser size
- **THEN** one comparable observation per variant is sufficient

#### Scenario: The PR also changes syntax

- **WHEN** an optimization changes the accepted syntax or the intended tree
- **THEN** the PR supplies both A/B results and the applicable syntax evidence
