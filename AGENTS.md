# Working on tree-sitter-typescript

This is a standalone TypeScript and TSX parser. Target the syntax accepted by the
pinned Microsoft TypeScript compiler. Keep Tree-sitter language ABI 15. Public
documentation and specifications are in English.

## Start here

1. Read [the contributor guide](CONTRIBUTING.md), the [review requirements](openspec/specs/grammar-workflow/spec.md)
   and the relevant [TS and TSX requirements](openspec/specs/typescript-syntax/spec.md).
2. Run `openspec list` and `openspec list --specs`. Reuse an active change for
   the task or create one with `openspec new change <change-id>`. Use the
   `spec-driven` schema and [project configuration](openspec/config.yaml).
3. Identify the base revision, affected dialects and relevant
   [test assets](CONTRIBUTING.md#test-assets). Reproduce bugs before editing.
   Record behavior in `typescript-syntax`. For a pure optimization, specify
   the metric and preserved behavior in `parser-performance`. Include design
   where applicable and record results before checking off tasks.

## Edit and test

- Shared rules live in [common/define-grammar.js](common/define-grammar.js).
  The [TS](typescript/grammar.js) and [TSX](tsx/grammar.js) entry points select
  the dialect. See [common/scanner.h](common/scanner.h) for external tokens.
- For syntax changes, add a [corpus test](test/corpus/) for real TS or TSX,
  including inherited JS or JSX. Verify with the pinned compiler or a matching
  Microsoft fixture. Separate syntax diagnostics from later type checking.
  Pair a rejection or recovery case with the nearest valid form. For ambiguous
  syntax, test the competing interpretation too.
- Mark shared cases with both `:language(typescript)` and `:language(tsx)`.
  Give each dialect-specific expectation its own case with just its marker.
  Assert CST nodes and fields, update affected [queries](queries/) and disclose
  incompatible tree changes.
- For scanner or ambiguity changes, [reparse using the edited previous tree](bindings/node/modules_test.js).
  Compare the resulting CST, including fields and `hasError`, with a fresh parse
  of the same final text.
- Include [A/B results](CONTRIBUTING.md#ab-measurements) for non-functional
  changes or optimizations affecting the generated parser, speed, size or
  memory use. Documentation-only and CI-only changes are exempt. Mixed changes
  need both kinds of evidence.
- Run `npm ci` at setup. After edits run `npm run generate` and `npm run build:node`.
  Commit both dialects' generated changes. Do not hand-edit generated files.

## Before a grammar PR

Run the [full checklist](CONTRIBUTING.md#verification), including lint, corpus,
Node, focused and full Microsoft tests, ABI and regeneration checks. Compare
individual baseline entries. Explain each removal and link a test confirming
the intended tree or recovery. Obtain explicit project maintainer approval
for every new disagreement before adding it to the baseline. Record the
decision in the PR.
For changes to shared grammar rules or the scanner, also [compare base and
candidate CSTs](test/differential/README.md#compare-csts-across-revisions)
on both pinned Microsoft suites, including recovery trees. Record changed
paths and explain each kind of change even if the syntax baseline is identical.
Report any checks that could not run and the reason.

Update OpenSpec tasks, validate with `openspec validate --all --strict --no-interactive`
and follow the [PR template](.github/pull_request_template.md). Follow the
[archive instructions](CONTRIBUTING.md#review-and-archive) for permanent and
one-off requirements. Record follow-up evidence in the new change and leave
previous archives intact. Feature branch checks are manual. A tag push creates
a GitHub Release, so a tag is unnecessary for testing.
