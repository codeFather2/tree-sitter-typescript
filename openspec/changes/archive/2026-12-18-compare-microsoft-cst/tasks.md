## 1. Review workflow

- [x] 1.1 Share the Microsoft input iterator and implement a base-to-candidate tree comparison.
- [x] 1.2 Test tokens, fields, comments, recovery, changed ranges and identical trees.
- [x] 1.3 Document the recipe and update the agent and PR checklists.
- [x] 1.4 Exercise both pinned suites on the resource fixes and validate the workflow.

## Evidence

On macOS arm64 with Node 22.24.0, tree-sitter 0.25.1 and TypeScript 7.1.2,
all four CST unit tests passed. The two Microsoft suites at
`715a8bf8d11b6ffac48be74167ea8caefa09e7a7` covered 15,983 virtual files
per run. The parser at `0773c76` differed on 354 paths from `f3f048f`
and 145 from `deb4c8a`. The documented archive and rebuild recipe produced
the same JSONL byte for byte for `f3f048f`. See the review evidence under
`openspec/changes/support-resource-declarations/` for the path list and
analysis. Agent instructions, contributor guide, configuration and PR
checklist now require this comparison. OpenSpec 1.1.1 strict validation
passed for both changes and both capabilities before archiving.
