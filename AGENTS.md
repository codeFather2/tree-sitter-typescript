# Working on tree-sitter-typescript

This is a standalone TypeScript and TSX parser. Target the syntax accepted by the
pinned Microsoft TypeScript compiler. Keep Tree-sitter language ABI 15. Public
documentation and specifications are in English.

## Start here

1. Read [the contributor guide](CONTRIBUTING.md) and the [OpenSpec review requirements](openspec/specs/grammar-workflow/spec.md).
2. Run `openspec list` and `openspec list --specs`. Reuse an active change for
   the task or create one with `openspec new change <change-id>`. Use the
   `spec-driven` schema and [project configuration](openspec/config.yaml).
3. Identify the base revision, affected dialects and relevant
   [test assets](CONTRIBUTING.md#test-assets). Reproduce bugs before editing.
   Record the expected behavior and verification tasks in the change.

## Edit and test

- Shared rules live in [common/define-grammar.js](common/define-grammar.js).
  The [TS](typescript/grammar.js) and [TSX](tsx/grammar.js) entry points select
  the dialect. See [common/scanner.h](common/scanner.h) for external tokens.
- For syntax changes, add a [corpus test](test/corpus/) for real TS or TSX,
  including inherited JS or JSX. Check the matching Microsoft syntax or fixture.
  Separate syntax diagnostics from later type checking. For ambiguous syntax,
  test the competing interpretation too.
- Exercise shared rules in both dialects. Mark dialect-specific corpus cases
  explicitly. Assert CST nodes and fields, update affected [queries](queries/)
  and disclose incompatible tree changes. For scanner or ambiguity changes,
  [compare an incremental edit with a fresh parse](bindings/node/modules_test.js).
- For non-functional changes and optimizations, include [A/B results](CONTRIBUTING.md#ab-measurements)
  in the PR. Mixed changes need both kinds of evidence.
- Run `npm ci` at setup. After edits run `npm run generate` and `npm run build:node`.
  Commit both dialects' generated changes. Do not hand-edit generated files.

## Before a grammar PR

Run the [full checklist](CONTRIBUTING.md#verification), including lint, corpus,
Node, focused and full Microsoft tests, ABI and regeneration checks. Compare
individual baseline entries. Get separate approval for every new disagreement.
Report any checks that could not run and the reason.

Update OpenSpec tasks, validate with `openspec validate --all --strict --no-interactive`
and follow the [PR template](.github/pull_request_template.md). Archive completed
changes using OpenSpec. Feature branch checks are manual. A tag push creates
a GitHub Release, so a tag is unnecessary for testing.
