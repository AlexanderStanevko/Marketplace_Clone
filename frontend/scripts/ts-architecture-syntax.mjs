import ts from 'typescript';

const localizedAttributes = /^(alt|aria-label|placeholder|title)$/;

function staticCopy(node) {
  if (!node) {
    return false;
  }
  if (ts.isStringLiteralLike(node)) {
    return Boolean(node.text.trim());
  }
  if (ts.isParenthesizedExpression(node)) {
    return staticCopy(node.expression);
  }
  if (ts.isConditionalExpression(node)) {
    return staticCopy(node.whenTrue) || staticCopy(node.whenFalse);
  }
  if (ts.isBinaryExpression(node)) {
    const operator = node.operatorToken.kind;
    if (operator === ts.SyntaxKind.AmpersandAmpersandToken) {
      return staticCopy(node.right);
    }
    return (
      (operator === ts.SyntaxKind.BarBarToken ||
        operator === ts.SyntaxKind.QuestionQuestionToken) &&
      (staticCopy(node.left) || staticCopy(node.right))
    );
  }
  return false;
}

function moduleSpecifier(node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    return node.moduleSpecifier;
  }
  if (ts.isExternalModuleReference(node)) {
    return node.expression;
  }
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
    return node.argument.literal;
  }
  if (
    ts.isCallExpression(node) &&
    (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
  ) {
    return node.arguments[0];
  }
}

export function inspectTypeScript(file, source) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const imports = [];
  const violations = [];

  function visit(node) {
    const specifier = moduleSpecifier(node);
    if (specifier && ts.isStringLiteralLike(specifier)) {
      imports.push(specifier.text);
    }
    if (file.endsWith('.tsx')) {
      if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) {
        violations.push('move named types into the owning type or model file');
      }
      if (
        (ts.isJsxText(node) && node.text.trim()) ||
        (ts.isJsxExpression(node) &&
          !ts.isJsxAttribute(node.parent) &&
          staticCopy(node.expression)) ||
        (ts.isJsxAttribute(node) &&
          localizedAttributes.test(node.name.getText(tree)) &&
          node.initializer &&
          staticCopy(
            ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer,
          ))
      ) {
        violations.push('translate static JSX copy through the shared locale');
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(tree);
  return { imports, violations };
}
