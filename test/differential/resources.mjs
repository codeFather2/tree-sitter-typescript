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
  return wrapperContext(modifiers.some(m => m.kind === SyntaxKind.ExportKeyword),
    modifiers.some(m => m.kind === SyntaxKind.DeclareKeyword));
}

function wrapperContext(exported, ambient) {
  return [exported && 'export', ambient && 'declare'].filter(Boolean).join(' ') || 'statement';
}

// Follow the operand / callee chain, stopping at a binary expression or leaf.
// In particular, equal spans cannot distinguish await f() from (await f)().
function compilerShape(node) {
  const shape = [];
  while (node) {
    switch (node.kind) {
      case SyntaxKind.AwaitExpression: shape.push('await'); break;
      case SyntaxKind.CallExpression: shape.push('call'); break;
      case SyntaxKind.NewExpression: shape.push('new'); break;
      case SyntaxKind.PropertyAccessExpression: shape.push('member'); break;
      case SyntaxKind.ElementAccessExpression: shape.push('index'); break;
      case SyntaxKind.NonNullExpression: shape.push('non-null'); break;
      case SyntaxKind.ParenthesizedExpression: shape.push('parens'); break;
      case SyntaxKind.PostfixUnaryExpression:
        shape.push('postfix');
        node = node.operand;
        continue;
      case SyntaxKind.BinaryExpression: return [...shape, 'binary', node.operatorToken.getText()];
      case SyntaxKind.Identifier: return [...shape, 'identifier'];
      case SyntaxKind.ObjectLiteralExpression: return [...shape, 'object'];
      case SyntaxKind.ArrayLiteralExpression: return [...shape, 'array'];
      case SyntaxKind.ArrowFunction: return [...shape, 'arrow'];
      case SyntaxKind.ConditionalExpression: return [...shape, 'conditional'];
      case SyntaxKind.JsxSelfClosingElement: return [...shape, 'jsx'];
      default: return [...shape, 'other'];
    }
    node = node.expression;
  }
  return shape;
}

function treeShape(node) {
  const shape = [];
  while (node) {
    const field = name => node.childForFieldName(name);
    switch (node.type) {
      case 'await_expression':
      case 'non_null_expression':
      case 'parenthesized_expression':
        shape.push(node.type === 'await_expression' ? 'await' :
          node.type === 'non_null_expression' ? 'non-null' : 'parens');
        node = node.namedChildren.find(c => !c.isExtra);
        break;
      case 'call_expression': shape.push('call'); node = field('function'); break;
      case 'new_expression': shape.push('new'); node = field('constructor'); break;
      case 'member_expression': shape.push('member'); node = field('object'); break;
      case 'subscript_expression': shape.push('index'); node = field('object'); break;
      case 'update_expression':
        if (field('operator').startIndex < field('argument').startIndex) return [...shape, 'other'];
        shape.push('postfix');
        node = field('argument');
        break;
      case 'assignment_expression': return [...shape, 'binary', '='];
      case 'sequence_expression': return [...shape, 'binary', ','];
      case 'augmented_assignment_expression':
      case 'binary_expression': return [...shape, 'binary', field('operator').text];
      case 'identifier':
      case 'undefined': return [...shape, 'identifier'];
      case 'object':
      case 'array': return [...shape, node.type];
      case 'arrow_function': return [...shape, 'arrow'];
      case 'ternary_expression': return [...shape, 'conditional'];
      case 'jsx_self_closing_element': return [...shape, 'jsx'];
      default: return [...shape, 'other'];
    }
  }
  return shape;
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
          shape: compilerShape(d.initializer),
        })),
      });
    }
    node.forEachChild(child => { pending.push(child); });
  }
  return lists.sort((a, b) => a.start - b.start);
}

function treeContext(node) {
  const parent = node.parent;
  if (parent.childForFieldName('body')?.id === node.id) return 'statement';
  switch (parent.type) {
    case 'for_statement':
      return parent.childForFieldName('initializer')?.id === node.id ? 'for' : 'invalid initializer';
    case 'for_in_statement': {
      if (parent.childForFieldName('left')?.id !== node.id) return 'invalid left';
      const prefix = parent.children.some(c => c.type === 'await') ? 'for await' : 'for';
      return prefix + ' ' + parent.childForFieldName('operator')?.text;
    }
    default: {
      const ambient = parent.type === 'ambient_declaration';
      const wrapper = ambient ? parent.parent : parent;
      const exported = wrapper.type === 'export_statement';
      if (exported && wrapper.childForFieldName('declaration')?.id !== (ambient ? parent : node).id) {
        return 'invalid export';
      }
      return wrapperContext(exported, ambient);
    }
  }
}

function treeSpan(node) {
  return node ? [node.startIndex, node.endIndex] : undefined;
}

export function treeResources(root) {
  return root.descendantsOfType('using_declaration').map(node => {
    const bindings = node.namedChildren.filter(c => c.type === 'variable_declarator');
    const keyword = node.children.find(c => !c.isNamed && c.type === 'using' && c.text === 'using');
    const modifier = node.childForFieldName('await');
    const valid = keyword && (!modifier ||
      (!modifier.isNamed && modifier.type === 'await' && modifier.text === 'await'));
    return {
      start: node.startIndex, end: (bindings.at(-1) ?? keyword)?.endIndex,
      context: valid ? treeContext(node) : 'invalid resource keyword', async: !!modifier,
      bindings: bindings.map(d => ({
        name: treeSpan(d.childForFieldName('name')),
        type: treeSpan(d.childForFieldName('type')?.namedChildren.find(c => !c.isExtra)),
        value: treeSpan(d.childForFieldName('value')),
        shape: treeShape(d.childForFieldName('value')),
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
