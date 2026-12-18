import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { API } from 'typescript/sync';
import { compilerResources, resourceDifferences } from './resources.mjs';

test('compiler resource flags and UTF-16 spans exclude const, trivia and semicolons', t => {
  const dir = mkdtempSync(join(tmpdir(), 'resource-flags-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'input.ts');
  const source = '/*🎉*/ using ж: /*X*/ T = f(), b=g(); const c = 1; await using d = h();';
  writeFileSync(file, source);
  const api = new API();
  const program = api.createProgram([file], { noLib: true, noResolve: true, types: [] });
  try {
    const lists = compilerResources(program.getSourceFile(file));
    assert.equal(lists.length, 2);
    assert.deepEqual(lists[0], {
      start: 7, end: 36, context: 'statement', async: false,
      bindings: [
        { name: [13, 14], type: [22, 23], value: [26, 29] },
        { name: [31, 32], type: undefined, value: [33, 36] },
      ],
    });
    assert.equal(lists[1].async, true);
    assert.equal(source.slice(lists[1].start, lists[1].end), 'await using d = h()');
  } finally {
    program.dispose();
    api.close();
  }
});

const list = {
  start: 5, end: 24, context: 'statement', async: false,
  bindings: [{ name: [11, 12], type: [14, 15], value: [18, 19] },
    { name: [21, 22], type: undefined, value: undefined }],
};
const next = { ...list, start: 30, end: 41, bindings: [], async: true };
const compare = (a, b) => [...resourceDifferences(a, b)];

test('missing and extra resource lists do not shift subsequent comparisons', () => {
  assert.deepEqual(compare([list, next], [next]), [{ missing: list }]);
  assert.deepEqual(compare([next], [list, next]), [{ extra: list }]);
  assert.deepEqual(compare([], [list]), [{ extra: list }]);
  assert.deepEqual(compare([list, next], [list, next]), []);
});

test('resource ranges, order, fields, context and disposal mode are significant', () => {
  for (const change of [
    { end: 25 }, { async: true }, { context: 'for of' },
    { bindings: [...list.bindings].reverse() },
    ...['name', 'type', 'value'].map(field => ({
      bindings: [{ ...list.bindings[0], [field]: undefined }, list.bindings[1]],
    })),
  ]) {
    const actual = { ...list, ...change };
    assert.deepEqual(compare([list], [actual]), [{ expected: list, actual }]);
  }
});
