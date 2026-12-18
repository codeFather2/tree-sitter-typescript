import assert from 'node:assert/strict';
import { test } from 'node:test';
import Parser from 'tree-sitter';
import languages from '../../bindings/node/index.js';
import { firstDifference } from './cst.mjs';

const parser = new Parser();
parser.setLanguage(languages.typescript);
const parse = text => parser.parse(text).rootNode;

test('identical trees including recovery and comments compare equal', () => {
  for (const text of ['/*😀*/ using x = f();', 'let x = ;', 'f(x;']) {
    assert.equal(firstDifference(parse(text), parse(text)), null);
  }
});

test('same named tree with different anonymous tokens or ranges is detected', () => {
  const a = parse('a && b;'), b = parse('a || b;');
  assert.equal(a.toString(), b.toString());
  const diff = firstDifference(a, b);
  assert.equal(diff.base.field, 'operator');
  assert.equal(diff.base.named, false);
  assert.equal(diff.base.type, '&&');
  assert.equal(diff.candidate.type, '||');
  assert.deepEqual(firstDifference(parse('a+ b;'), parse('a +b;')).candidate.range, [2, 3]);
});

test('comment changes and missing tokens are observable', () => {
  assert.equal(firstDifference(parse('x/*a*/;'), parse('x     ;')).base.type, 'comment');
  const missing = parse('f(x;').descendantsOfType('arguments')[0].lastChild;
  const present = parse('f(x);').descendantsOfType('arguments')[0].lastChild;
  assert.equal(firstDifference(missing, present).base.missing, true);
});

test('field changes alone are significant', () => {
  const tree = parse('a + b;');
  const cursor = tree.walk();
  Object.defineProperty(cursor, 'currentFieldName', { value: 'unexpected' });
  assert.equal(firstDifference(tree, { walk: () => cursor }).candidate.field, 'unexpected');
});
