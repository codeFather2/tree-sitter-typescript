const assert = require('node:assert/strict');
const { test } = require('node:test');
const Parser = require('tree-sitter');

// Include anonymous tokens and field names that node.toString() can omit.
function snapshot(node) {
  return {
    type: node.type, named: node.isNamed, missing: node.isMissing, hasError: node.hasError,
    start: node.startIndex, end: node.endIndex,
    children: node.children.map((child, i) => [node.fieldNameForChild(i), snapshot(child)]),
  };
}

for (const dialect of ['typescript', 'tsx']) {
  const language = require('./' + dialect);

  test(dialect + ' distinguishes import phases from bindings during edits', () => {
    const parser = new Parser();
    parser.setLanguage(language);
    const original = 'import source from "pkg";';
    const edited = 'import source wasm from "pkg";';
    const tree = parser.parse(original);
    const statement = tree.rootNode.firstNamedChild;
    assert.equal(statement.childForFieldName('phase'), null);
    assert.equal(statement.firstNamedChild.text, 'source');

    const index = original.indexOf(' from');
    const start = { row: 0, column: index };
    tree.edit({
      startIndex: index, oldEndIndex: index, newEndIndex: index + 5,
      startPosition: start, oldEndPosition: start, newEndPosition: { row: 0, column: index + 5 },
    });
    const updated = parser.parse(edited, tree).rootNode;
    assert.equal(updated.hasError, false);
    const fresh = parser.parse(edited).rootNode;
    assert.deepEqual(snapshot(updated), snapshot(fresh));
    const changed = updated.firstNamedChild;
    assert.equal(changed.childForFieldName('phase').text, 'source');
    assert.equal(changed.firstNamedChild.text, 'wasm');
    assert.equal(changed.childForFieldName('source').text, '"pkg"');
  });

  test(dialect + ' exposes static and dynamic import phases to queries', () => {
    const parser = new Parser();
    parser.setLanguage(language);
    const query = new Parser.Query(language, `
      (import_statement phase: ["source" "defer"] @phase)
      (import_phase_expression phase: ["source" "defer"] @phase)
    `);
    const tree = parser.parse(`
      import defer * as ns from "pkg";
      import source plugin from "plugin.wasm";
      import source from "ordinary";
      import.defer("pkg");
      import.source("plugin.wasm");
    `);
    assert.equal(tree.rootNode.hasError, false);
    assert.deepEqual(query.captures(tree.rootNode).map(c => c.node.text),
      ['defer', 'source', 'defer', 'source']);
  });

  test(dialect + ' enforces phase-specific forms', () => {
    const parser = new Parser();
    parser.setLanguage(language);
    // TypeScript diagnoses these during checking, after syntactic diagnostics.
    for (const text of [
      'import source * as mod from "pkg";',
      'import source { mod } from "pkg";',
      'import defer mod from "pkg";',
      'import defer { mod } from "pkg";',
      'import.source;',
      'import.defer;',
      'import.source<T>("pkg");',
    ]) {
      assert.equal(parser.parse(text).rootNode.hasError, true, text);
    }
  });
}
