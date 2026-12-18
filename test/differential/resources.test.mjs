import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { API } from 'typescript/sync';
import Parser from 'tree-sitter';
import languages from '../../bindings/node/index.js';
import { compilerResources, treeResources, resourceDifferences } from './resources.mjs';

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
        { name: [13, 14], type: [22, 23], value: [26, 29], shape: ['call', 'identifier'] },
        { name: [31, 32], type: undefined, value: [33, 36], shape: ['call', 'identifier'] },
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

test('resource comparison checks wrappers, loop roles and initializer structure', t => {
  const dir = mkdtempSync(join(tmpdir(), 'resource-shape-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const api = new API();
  t.after(() => api.close());
  for (const [ext, language] of [['ts', languages.typescript], ['tsx', languages.tsx]]) {
    const text = [
      'export declare using x: T;',
      'for (;;) using y = f();',
      'for (const item of xs) using z = f();',
      'async function f(){ await using a = await new Client().connect(); }',
      'using b = a < b && c > (d);',
    ].join('\n');
    const file = join(dir, 'input.' + ext);
    writeFileSync(file, text);
    const program = api.createProgram([file], { noLib: true, noResolve: true, types: [] });
    try {
      assert.equal(program.getSyntacticDiagnostics().length, 0);
      const expected = compilerResources(program.getSourceFile(file));
      const parser = new Parser();
      parser.setLanguage(language);
      const root = parser.parse(text).rootNode;
      assert.equal(root.hasError, false);
      const actual = treeResources(root);
      assert.deepEqual(actual.map(r => r.context), [
        'export declare', 'statement', 'statement', 'statement', 'statement',
      ]);
      assert.deepEqual(compare(expected, actual), []);
      // Simulate a missing anonymous keyword with unchanged binding ranges.
      const decl = root.descendantsOfType('using_declaration')[0];
      const withoutKeyword = {
        startIndex: decl.startIndex, namedChildren: decl.namedChildren,
        children: decl.children.filter(c => c.type !== 'using'),
        childForFieldName: name => decl.childForFieldName(name),
      };
      const broken = treeResources({ descendantsOfType: () => [withoutKeyword] });
      assert.equal(compare([expected[0]], broken)[0].actual.context, 'invalid resource keyword');
      actual[3].bindings[0].shape = ['call', 'member', 'await', 'new', 'identifier'];
      actual[4].bindings[0].shape = ['call', 'identifier'];
      assert.equal(compare(expected, actual).length, 2);
    } finally {
      program.dispose();
    }
  }
});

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
