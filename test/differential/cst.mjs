// Use public names, not generated symbol IDs, which can differ by build.
// Preorder plus depth encodes the complete ordered tree without recursion.
function advance(cursor) {
  if (cursor.gotoFirstChild()) return true;
  while (!cursor.gotoNextSibling()) {
    if (!cursor.gotoParent()) return false;
  }
  return true;
}

function describe(cursor) {
  if (!cursor) return null;
  const node = cursor.currentNode;
  return {
    depth: cursor.currentDepth, field: cursor.currentFieldName, type: cursor.nodeType,
    named: cursor.nodeIsNamed, missing: cursor.nodeIsMissing, error: node.hasError,
    range: [cursor.startIndex, cursor.endIndex], parent: node.parent?.type,
  };
}

export function firstDifference(base, candidate) {
  const a = base.walk(), b = candidate.walk();
  // Error nodes and missing tokens determine hasError for their ancestors.
  for (;;) {
    if (a.currentDepth !== b.currentDepth || a.nodeType !== b.nodeType ||
        a.nodeIsNamed !== b.nodeIsNamed || a.nodeIsMissing !== b.nodeIsMissing ||
        a.currentFieldName !== b.currentFieldName ||
        a.startIndex !== b.startIndex || a.endIndex !== b.endIndex) {
      return { base: describe(a), candidate: describe(b) };
    }
    const moreA = advance(a), moreB = advance(b);
    if (moreA !== moreB) return { base: moreA ? describe(a) : null, candidate: moreB ? describe(b) : null };
    if (!moreA) return base.hasError === candidate.hasError ? null :
      { base: describe(a), candidate: describe(b) };
  }
}
