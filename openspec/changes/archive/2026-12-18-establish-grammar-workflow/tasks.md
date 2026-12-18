## 1. Define the workflow

- [x] 1.1 Configure OpenSpec and describe the review requirements with scenarios.
- [x] 1.2 Add the agent entry point, contributor guide, test asset links and PR template.

## 2. Verify the instructions

- [x] 2.1 Check generation, ABI, lint, corpus, bindings and differential commands against the pinned dependencies.
- [x] 2.2 Verify the focused example, A/B command, documentation links and strict OpenSpec validation.

### Results for 3b18583

- **2.1** Node.js 26.13.1, npm 11.20.0, Tree-sitter CLI 0.26.6 and TypeScript
  7.1.2. Clean installation, generation, Node rebuild and lint passed.
  Both ABI 15 source directories matched the committed files. All 117 corpus
  runs, 8 Node tests and 170 focused comparisons passed. The pinned 15,983-file
  comparison matched the baseline (481 onlyCompiler, 112 onlyTreeSitter).
- **2.2** The shared import example passed in both dialects. The timing command
  completed a warm-up and five samples on `examples/parser.ts` as a command
  check. This documentation change had no parser performance claim.
  All 53 local references resolved. OpenSpec 1.1.1 strict validation passed
  for the change and the archived specification.
