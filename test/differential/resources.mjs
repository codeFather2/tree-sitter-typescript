import { isDeepStrictEqual } from 'node:util';
import { NodeFlags, SyntaxKind } from 'typescript/ast';

// Both JS APIs expose UTF-16 offsets. Ignore separators and trailing trivia.
function span(node) {
  return node && [node.getStart(), node.end];
}

function compilerContext(node) {
  switch (node.parent.kind) {
    case SyntaxKind.ForStatement: return 'for';
    case SyntaxKind.ForOfStatement: return node.parent.awaitModifier ? 'for await of' : 'for of';
    case SyntaxKind.ForInStatement: return 'for in';
  }
  const modifiers = node.parent.modifiers ?? [];
  if (modifiers.some(m => m.kind === SyntaxKind.ExportKeyword)) return 'export';
  if (modifiers.some(m => m.kind === SyntaxKind.DeclareKeyword)) return 'declare';
  return 'statement';
}

export function compilerResources(source) {
  const lists = [];
  // Some compiler fixtures are too deeply nested for recursive traversal.
  const pending = [source];
  while (pending.length) {
    const node = pending.pop();
    if (node.kind === SyntaxKind.VariableDeclarationList && (node.flags & NodeFlags.Using)) {
      lists.push({
        start: node.getStart(), end: node.end, context: compilerContext(node),
        async: (node.flags & NodeFlags.AwaitUsing) === NodeFlags.AwaitUsing,
        bindings: node.declarations.map(d => ({
          name: span(d.name), type: span(d.type), value: span(d.initializer),
        })),
      });
    }
    node.forEachChild(child => { pending.push(child); });
  }
  return lists.sort((a, b) => a.start - b.start);
}

function treeContext(node) {
  const parent = node.parent;
  switch (parent.type) {
    case 'for_statement':
      return parent.childForFieldName('initializer')?.id === node.id ? 'for' : 'invalid initializer';
    case 'for_in_statement': {
      if (parent.childForFieldName('left')?.id !== node.id) return 'invalid left';
      const prefix = parent.children.some(c => c.type === 'await') ? 'for await' : 'for';
      return prefix + ' ' + parent.childForFieldName('operator')?.text;
    }
    case 'export_statement': return 'export';
    case 'ambient_declaration': return 'declare';
    default: return 'statement';
  }
}

function treeSpan(node) {
  return node ? [node.startIndex, node.endIndex] : undefined;
}

export function treeResources(root) {
  return root.descendantsOfType('using_declaration').map(node => {
    const bindings = node.namedChildren.filter(c => c.type === 'variable_declarator');
    const keyword = node.children.find(c => c.type === 'using');
    return {
      start: node.startIndex, end: (bindings.at(-1) ?? keyword)?.endIndex,
      context: treeContext(node), async: node.childForFieldName('await') !== null,
      bindings: bindings.map(d => ({
        name: treeSpan(d.childForFieldName('name')),
        type: treeSpan(d.childForFieldName('type')?.namedChildren.find(c => !c.isExtra)),
        value: treeSpan(d.childForFieldName('value')),
      })),
    };
  });
}

// Pair by start so that a single missing binding list cannot shift later matches.
export function* resourceDifferences(expected, actual) {
  let i = 0, j = 0;
  while (i < expected.length || j < actual.length) {
    const a = expected[i], b = actual[j];
    if (!b || (a && a.start < b.start)) {
      yield { missing: a };
      i++;
    } else if (!a || b.start < a.start) {
      yield { extra: b };
      j++;
    } else {
      if (!isDeepStrictEqual(a, b)) yield { expected: a, actual: b };
      i++;
      j++;
    }
  }
}
