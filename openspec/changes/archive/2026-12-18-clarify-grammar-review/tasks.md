## 1. Check assumptions

- [x] 1.1 Compare marker coverage and compiler results in an isolated checkout of 3b18583.
- [x] 1.2 Exercise the OpenSpec 1.1.1 validation and archive path with a temporary optimization.

## 2. Clarify contributor requirements

- [x] 2.1 Update workflow and syntax specifications, agent instructions, configuration, PR template and guides.
- [x] 2.2 Record the scope and verification of the original workflow change.
- [x] 2.3 Apply explicit dialect markers and verify unchanged inputs and expected trees.
- [x] 2.4 Run the project checks, verify documentation links and validate OpenSpec.

## Verification results

- **1.1 and 2.3** Tree-sitter CLI 0.26.6 ran an unmarked example once.
  The base had 117 runs. The candidate passed 230 runs across 113 shared,
  two TS-only and two TSX-only examples. Removing language markers from
  both revisions produced identical corpus files. TypeScript 7.1.2 reported
  TS17008 for the bare generic arrow in TSX, so that assertion stays TS-only.
- **1.2** In an isolated checkout OpenSpec 1.1.1 rejected an empty delta,
  accepted the one-off parser size requirement under strict validation and
  archived it with `--skip-specs` without modifying the current specifications.
- **2.1 and 2.2** Added the source import capability and clarified the workflow.
  Scoped the previous proposal to 3b18583 and recorded its run results.
- **2.4** Node.js 26.13.1 and npm 11.20.0. Regeneration matched both committed
  ABI 15 directories. Lint, eight Node tests (including the stronger incremental
  comparison), 170 focused comparisons and the 15,983-file Microsoft comparison
  passed. The baseline stayed at 481 onlyCompiler and 112 onlyTreeSitter.
  Local documentation links, shell syntax and strict OpenSpec validation passed.

### Existing corpus limitations

We also checked each corpus input in isolation with the pinned compiler under
the differential runner's ESNext options. The following twelve examples had
syntactic diagnostics in both dialects. This is separate from the Microsoft
fixture baseline. We preserved their historical Tree-sitter expectations.

| Corpus case | First MS diagnostic |
| --- | --- |
| Ambient declarations | TS1005 |
| Flow-style ambient class declarations with commas | TS1144 |
| Flow module.exports declarations | TS1005 |
| Ambient export function declarations | TS1131 |
| Objects with reserved words as keys | TS1005 |
| Type annotations in parenthesized expressions | TS1005 |
| Flow Import Types | TS1005 |
| Flow exact object types | TS1131 |
| Literal types | TS1110 |
| Flow type parameter constraint syntax | TS1005 |
| Non-null assertion operator | TS1005 |
| Import assert | TS2880 |
