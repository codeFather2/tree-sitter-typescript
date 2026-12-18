## Why

At `deb4c8a`, both parsers can accept `using x = open();` while Tree-sitter
reports an assignment and Microsoft TypeScript reports a declaration. The
[base audit](design.md#context) found 163 such declaration lists across 68
jointly accepted virtual files, invisible to the syntax-error baseline.

## What Changes

- Compare resource declaration structure with TypeScript 7.1.2 before
  changing the shared TS and TSX rules. Test both missing and spurious lists.
- **BREAKING** Replace expression trees for resource declarations with
  `using_declaration` nodes containing ordered `variable_declarator` children.
  Preserve the distinction between awaiting iteration and awaiting disposal.
- Cover typed and multiple bindings, loop headers, line breaks, contextual
  identifiers, JSX initializers and recovery. Follow the compiler's parsing
  phase even where a later check reports an error.
- Resolve the 23 resource-related
  [baseline](../../../test/differential/microsoft.txt)
  entries identified in the design. Verify each removal independently.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `typescript-syntax` covers resource declarations, competing expressions
  and their observable CST in TS and TSX.

## Impact

This is a syntax change. Consumers matching assignments or await expressions
for resource declarations will need to migrate their queries. The affected
surfaces are the shared grammar, potentially the scanner, both generated
parsers and node schemas, queries, corpus, Node and differential tests.
Language ABI 15 stays fixed. No runtime disposal, type checking, optimization,
CI, release or dependency changes are proposed.

The maintainer approved the initial scope. The review follow-up extends
the [syntax contract](specs/typescript-syntax/spec.md) and [design](design.md)
to cover operator precedence, comment boundaries, iteration lists and
initializer shape. See the [tasks](tasks.md) for verification evidence.
