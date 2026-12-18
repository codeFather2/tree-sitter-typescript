## Context

The compiler baseline records syntax diagnostics. Two successful parses may
disagree on calls, declarations or operator precedence.

## Decisions

Use the same virtual file iterator and one Tree-sitter runtime for both
bindings. Compare ordered nodes including anonymous tokens, fields, comments,
ranges, missing nodes and errors. Include files with recovery. Record each
changed path with a first difference and enough information to inspect both
trees. Group comparable changes for review and keep the acceptance baseline
independent.

## Risks

A generated diff can be large. Keep detailed per-file output outside the
repository and commit a summary with references to tests. An unsupported
binding or missing input must fail the command.
