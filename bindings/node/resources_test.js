const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const Parser = require('tree-sitter');
const snapshot = require('./snapshot');

function point(text, index) {
  const lines = text.slice(0, index).split('\n');
  return { row: lines.length - 1, column: lines.at(-1).length };
}

function checkEdit(parser, before, start, removed, inserted) {
  const tree = parser.parse(before);
  const oldEnd = start + removed.length;
  const newEnd = start + inserted.length;
  const after = before.slice(0, start) + inserted + before.slice(oldEnd);
  tree.edit({
    startIndex: start, oldEndIndex: oldEnd, newEndIndex: newEnd,
    startPosition: point(before, start), oldEndPosition: point(before, oldEnd),
    newEndPosition: point(after, newEnd),
  });
  const result = parser.parse(after, tree).rootNode;
  assert.deepEqual(snapshot(result), snapshot(parser.parse(after).rootNode), after);
}

for (const dialect of ['typescript', 'tsx']) {
  const language = require('./' + dialect);
  const parser = new Parser();
  parser.setLanguage(language);

  test(dialect + ' keeps disposal and iteration modifiers independent', () => {
    for (const outer of ['', ' await']) {
      for (const inner of ['', 'await ']) {
        const source = `for${outer} (${inner}using x of xs) {}`;
        const loop = parser.parse(source).rootNode.firstNamedChild;
        assert.equal(loop.hasError, false);
        assert.equal(loop.children.some(c => c.type === 'await'), !!outer);
        assert.equal(loop.childForFieldName('operator').text, 'of');
        assert.equal(loop.childForFieldName('right').text, 'xs');
        const decl = loop.childForFieldName('left');
        assert.equal(decl.type, 'using_declaration');
        assert.equal(decl.childForFieldName('await')?.text, inner ? 'await' : undefined);
        assert.equal(decl.firstNamedChild.childForFieldName('name').text, 'x');
        assert.equal(decl.firstNamedChild.childForFieldName('value'), null);
      }
    }
  });

  test(dialect + ' exposes resource tokens and bindings to project queries', () => {
    const source = 'using a = /* value */ f(), b = g(); await using c = h(); using();';
    const root = parser.parse(source).rootNode;
    assert.equal(root.hasError, false);
    const queries = require('../../tree-sitter.json').grammars.find(g => g.name === dialect);
    function captures(kind, name) {
      const query = new Parser.Query(language, [queries[kind]].flat().map(file =>
        readFileSync(resolve(__dirname, '../..', file), 'utf8')).join('\n'));
      return query.captures(root).filter(c => c.name === name).map(c => c.node.text);
    }
    assert.deepEqual(captures('locals', 'local.definition'), ['a', 'b', 'c']);
    assert.deepEqual(captures('highlights', 'keyword'), ['using', 'await', 'using']);
    assert.deepEqual(captures('highlights', 'operator'), ['=', '=', '=']);
  });

  test(dialect + ' preserves anonymous resource and logical tokens at their exact ranges', () => {
    for (const space of ['\u00a0', '\ufeff', '\u2003', '\u3000']) {
      for (const op of ['&&', '||']) {
        const text = `await using x${space}=${space}a < b ${op} c > (d);`;
        const root = parser.parse(text).rootNode;
        assert.equal(root.hasError, false);
        const decl = root.firstNamedChild;
        const binding = decl.firstNamedChild;
        const value = binding.childForFieldName('value');
        for (const [node, token] of [
          [decl.childForFieldName('await'), 'await'], [decl.child(1), 'using'],
          [binding.child(1), '='], [value.childForFieldName('operator'), op],
          [value.childForFieldName('left').childForFieldName('operator'), '<'],
          [value.childForFieldName('right').childForFieldName('operator'), '>'],
        ]) {
          assert.equal(node.isNamed, false);
          assert.equal(node.type, token);
          assert.equal(node.text, token);
          assert.equal(node.startIndex, text.indexOf(token));
          assert.equal(node.endIndex, node.startIndex + token.length);
        }
      }
    }
  });

  test(dialect + ' stops recovery at the declaration terminator', () => {
    const split = parser.parse('export using\nx = f();').rootNode;
    assert.equal(split.hasError, true);
    assert.equal(split.descendantsOfType('using_declaration').length, 0);
    assert.equal(split.lastNamedChild.text, 'x = f();');
    assert.equal(split.lastNamedChild.hasError, false);
    for (const text of ['using x = ;', 'using x = f(), y = /* missing */ ;',
      'using x =\u00a0;', 'using x =\ufeff;']) {
      const root = parser.parse(text + ' next();').rootNode;
      assert.equal(root.hasError, true);
      assert.equal(root.firstNamedChild.type, 'using_declaration');
      assert.equal(root.lastNamedChild.type, 'expression_statement');
      assert.equal(root.lastNamedChild.text, 'next();');
      assert.equal(root.lastNamedChild.hasError, false);
    }
  });

  test(dialect + ' reparses resource edits like a fresh parse in both directions', () => {
    // The marker denotes the insertion point in the original text.
    const edits = [
      ['let /*|*/ {x} = f();', '\n'],
      ['function f(){ return /*|*/ (x); }', '\n'],
      ['for (using /*|*/ x of xs) {}', '\n'],
      ['using /*|*/ in xs;', '\n'],
      ['for (using| x of xs) {}', '\n'],
      ['for (using x| of xs) {}', '\n'],
      ['using| in_value = x;', ' /*\n*/'],
      ['using x|= f();', '\u00a0'],
      ['using x =\ufeff|; next();', 'f()'],
      ['using result = a < b &| c > (d);', '&'],
      ['await using x = await new Client()|;', '.connect()'],
      ['await x|;', '++'],
      ['|using x = f();', 'await '],
      ['for| (await using x of xs) {}', ' await'],
      ['for (|using x of xs) {}', 'await '],
      ['for (await using |of xs) {}', 'of '],
      ['for (using |of xs) {}', 'x '],
      ['using| x = f();', '\n'],
      ['await using| x = f();', ' /*\n*/'],
      ['using /*|*/ x = f();', '\n'],
      ['using x = |; next();', 'f()'],
      ['using x = |f();', '/* comment */ '],
      ['using x = await f|();', '<T>'],
    ];
    if (dialect === 'tsx') edits.push(['using view = <View| />;', ' prop={value}']);
    for (const [marked, inserted] of edits) {
      const start = marked.indexOf('|');
      checkEdit(parser, marked.replace('|', ''), start, '', inserted);
      checkEdit(parser, marked.replace('|', inserted), start, inserted, '');
    }
  });
}
