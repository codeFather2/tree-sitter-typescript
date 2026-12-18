## Evidence

The maintainer approved the proposed scope before implementation.
See the [verification report](verification.md) for reproduction on `deb4c8a`,
the [fixed set of 163 lists](base-lists.txt), the individual reasons and
regression tests for all 23 baseline removals, and checks on `757966c`.

Node 22.24.0, TypeScript 7.1.2 and CLI 0.26.6 on macOS arm64. Lint passed,
264 corpus parses, 19 Node tests and 288 focused comparisons passed.
The full run retained all original lists and matched 201 lists in 89 files.
The 15,983-file baseline fell from 593 to 570 disagreements with zero
additions. Both ABI 15 parsers regenerated cleanly. OpenSpec 1.1.1 strict
validation passed. The report is ready for PR review. The change remains
active until the implementation has been reviewed.

## 1. Review and reproduce

- [x] 1.1 Record maintainer approval of the CST and diagnostic scope before implementation.
- [x] 1.2 On `deb4c8a` use Node 22, `npm ci` and `npm run build:node`. Record versions, base trees for both dialects and the full Microsoft result against the pinned checkout.
- [x] 1.3 Confirm the 23 paths and directions in the design. Record syntactic diagnostics separately from the later checks for each disputed form.

## 2. Establish failing tests before editing grammar rules

- [x] 2.1 Add a resource-specific comparison to the differential runner. Test async flag masks, ordinary `const`, ordered lists, false positives, Unicode spans and missing declarations.
- [x] 2.2 Reproduce the 163 misclassified lists in 68 jointly accepted files. Save their identities for candidate comparison and document how to repeat the measurement.
- [x] 2.3 Add focused compiler cases and expected corpus trees for declarations, wrappers, both loop forms, line breaks, comments and competing identifiers. Mark shared cases with both `:language(typescript)` and `:language(tsx)`.
- [x] 2.4 Add separate TS and TSX expectations for the JSX initializer. Pair each malformed example with its nearest valid form and assert recovery at the next statement.

## 3. Implement the reviewed CST

- [x] 3.1 Replace the assignment prefix with shared declaration rules. Preserve typed and multiple bindings, contextual expressions, ambient and exported forms.
- [x] 3.2 Add classic and iteration headers. Test all four combinations of iteration and disposal, `of` ambiguities, `in` and the compiler's empty-list case.
- [x] 3.3 Verify line boundaries and automatic semicolon insertion. Document any necessary scanner changes and test state restoration if state changes.
- [x] 3.4 Run `npm run generate` with locked CLI 0.26.6 and `npm run build:node`. Review both node schemas, update affected queries and document migration from expression trees.

## 4. Verify and report

- [x] 4.1 Add Node checks for fields, anonymous tokens, query captures and ordinary identifier uses in both dialects.
- [x] 4.2 Insert and remove `await`, `of`, comments and line breaks. Include a TSX edit. Reparse using the edited previous tree and compare with a fresh parse of the final text, including ranges, tokens, fields and `hasError`.
- [x] 4.3 Run `npm run lint`, `npm run test:corpus`, `npm test` and `npm run test:differential`. Record versions and results.
- [x] 4.4 Run the full [Microsoft comparison](../../../test/differential/README.md#compare-the-microsoft-corpus). Require all 163 original lists to match, check newly accepted lists and report missing or extra declarations.
- [x] 4.5 Review all changed paths, virtual files and directions. Link a CST or recovery test and explanation for each of the 23 targeted removals. Investigate any other change. Obtain explicit project maintainer approval before adding any new disagreement.
- [x] 4.6 Rerun the full comparison against the reviewed baseline. Verify ABI 15 and clean regeneration against committed `typescript/src` and `tsx/src` using the [verification commands](../../../CONTRIBUTING.md#verification).
- [ ] 4.7 Record evidence in this change and the PR, run `openspec validate --all --strict --no-interactive` and follow the project's review and archive process.

## 5. Review follow-up

See the [review report](review.md) for reproduction, commands, versions,
results and limitations, and the [CST manifest](cst-changes.tsv) for changed
virtual paths. The original implementation evidence above remains historical.

- [x] 5.1 Reproduce R1–R8 on `f3f048f` in both dialects and strengthen the resource projection before editing the grammar.
- [x] 5.2 Correct logical comparisons, comment handling, await precedence, header boundaries, Unicode whitespace and iteration lists. Cover the competing forms and incremental edits.
- [x] 5.3 Verify the 394 focused comparisons, 303 corpus parses, 26 Node tests and all 201 resource lists with no baseline changes. Regenerate both ABI 15 parsers against `0773c76`.
- [x] 5.4 Compare all 15,983 Microsoft virtual sources against both bases. Review 354 and 145 changed trees respectively. Validate the OpenSpec changes.
