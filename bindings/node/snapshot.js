// Include anonymous tokens and field names that node.toString() can omit.
module.exports = function snapshot(node) {
  return {
    type: node.type, named: node.isNamed, missing: node.isMissing, hasError: node.hasError,
    start: node.startIndex, end: node.endIndex,
    startPosition: node.startPosition, endPosition: node.endPosition,
    children: node.children.map((child, i) => [node.fieldNameForChild(i), snapshot(child)]),
  };
};
