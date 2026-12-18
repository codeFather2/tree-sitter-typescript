## 1. Reproduce the review findings

- [x] 1.1 Run the documented checks on Node.js 22 in an isolated checkout.
- [x] 1.2 Compare explicit and unmarked TS and TSX examples, alone and in sequence.

## 2. Align the documentation and specification

- [x] 2.1 Update the guide, agent instructions, configuration and baseline requirement.
- [x] 2.2 Verify the generated context, Markdown references and strict OpenSpec validation.

## Verification on 5703bb5

### 1.1 Node.js 22

On macOS arm64 with Node.js 22.24.0 and npm 10.9.9, a clean export passed
`npm ci`, generation with Tree-sitter CLI 0.26.6, Node binding rebuild and lint.
Both generated directories matched the committed ABI 15 sources. All 230
corpus runs and 8 Node tests passed. TypeScript 7.1.2 agreed on all 170 focused
comparisons. The 15,983-file Microsoft comparison matched the pinned baseline
of 481 onlyCompiler and 112 onlyTreeSitter entries.

### 1.2 Dialect selection

An isolated corpus used the existing “Type assertions” and “Type arguments in
JSX” examples. With no markers, the first case matched TS and the second
matched TSX. Repeating the TS assertion twice passed only the first time.
The JSX example passed after either an explicit TS or an explicit TSX case.
Explicit `:language(flow)` produced the same results as `:language(tsx)`.
These experiments used temporary inputs and left the tracked corpus intact.

### 2.1–2.2 Documentation and OpenSpec

The requirement and agent instructions now require test evidence for resolved
cases. OpenSpec 1.1.1 included both specification paths in the generated tasks
context. Strict validation passed for the change and both active specifications.
All 62 local Markdown references and the shell syntax in the guides checked out.
