## MODIFIED Requirements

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
