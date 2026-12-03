import { readdirSync, readFileSync } from 'node:fs';
import { posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
const layers = ['shared', 'entities', 'features', 'widgets', 'pages', 'app', 'main.tsx'];
const lineLimit = 150;
const sourceFiles = new Map(
  readdirSync(sourceRoot, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(tsx?|css)$/.test(entry.name))
    .map((entry) => {
      const path = `${entry.parentPath}/${entry.name}`;
      return [relative(sourceRoot, path).replaceAll('\\', '/'), readFileSync(path, 'utf8')];
    }),
);
const failures = [];

function moduleOf(path) {
  const [layer, slice] = path.split('/');
  return layer === 'app' || layer === 'main.tsx' ? layer : `${layer}/${slice}`;
}

function checkImport(file, specifier) {
  const owner = moduleOf(file);
  if (specifier.startsWith('.')) {
    const target = posix.normalize(posix.join(posix.dirname(file), specifier));
    if (moduleOf(target) !== owner) {
      failures.push(`${file}: use a public alias import for ${specifier}`);
    }
    return;
  }

  if (!specifier.startsWith('@/')) {
    return;
  }
  const target = specifier.slice(2);
  const targetOwner = moduleOf(target);
  const [sourceLayer] = owner.split('/');
  const [targetLayer] = targetOwner.split('/');
  const sharedSegment = sourceLayer === 'shared' && targetLayer === 'shared';
  const publicFile = target === 'shared/styles/index.css' ? target : `${target}/index.ts`;

  if (targetOwner === owner) {
    failures.push(`${file}: use a relative import for ${specifier}`);
  } else if (!sourceFiles.has(publicFile) || (target !== targetOwner && publicFile !== target)) {
    failures.push(`${file}: ${specifier} must use the target's public entry point`);
  } else if (
    !layers.includes(targetLayer) ||
    (!sharedSegment && layers.indexOf(targetLayer) >= layers.indexOf(sourceLayer))
  ) {
    failures.push(`${file}: ${specifier} breaks the FSD layer direction`);
  }
}

function checkTypeScript(file, source) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  for (const statement of tree.statements) {
    if (ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) {
      const { moduleSpecifier } = statement;
      if (moduleSpecifier && ts.isStringLiteral(moduleSpecifier)) {
        checkImport(file, moduleSpecifier.text);
      }
    }
  }

  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      checkImport(file, node.arguments[0].text);
    }
    if (file.endsWith('.tsx')) {
      if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) {
        failures.push(`${file}: move named types into the owning type or model file`);
      }
      if (
        (ts.isJsxText(node) && node.text.trim()) ||
        (ts.isJsxAttribute(node) &&
          /^(alt|aria-label|placeholder|title)$/.test(node.name.getText(tree)) &&
          node.initializer &&
          ts.isStringLiteral(node.initializer) &&
          node.initializer.text.trim())
      ) {
        failures.push(`${file}: translate static JSX copy through the shared locale`);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}

const customProperties = new Set(
  [...sourceFiles]
    .filter(([file]) => file.startsWith('shared/styles/'))
    .flatMap(([, css]) => [...css.matchAll(/(--[\w-]+)\s*:/g)].map(([, token]) => token)),
);

for (const [file, source] of sourceFiles) {
  const isTest = /\.test\.tsx?$/.test(file);
  if (!isTest && source.replace(/\r?\n$/, '').split(/\r?\n/).length > lineLimit) {
    failures.push(`${file}: exceeds ${lineLimit} physical lines`);
  }
  if (/\.tsx?$/.test(file)) {
    checkTypeScript(file, source);
  } else if (!/^shared\/styles\/(themes\/|tokens\/palette\.css$)/.test(file)) {
    let css = source.replace(/\/\*[\s\S]*?\*\//g, '');
    if (file === 'shared/styles/tokens/borders.css') {
      // Preserve the starter modal shadow token and keep checking the remaining declarations.
      css = css.replace('--shadow-modal: 0 0 15px rgb(0 0 0 / 30%);', '');
    }
    if (/#[\da-f]{3,8}\b|\brgba?\(/i.test(css)) {
      failures.push(`${file}: use a semantic CSS token for raw colors`);
    }
    if (file.endsWith('.module.css')) {
      for (const [, token] of css.matchAll(/var\(\s*(--[\w-]+)/g)) {
        if (!customProperties.has(token) && !css.includes(`${token}:`)) {
          failures.push(`${file}: undefined CSS token ${token}`);
        }
      }
    }
  }
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(
    `Checked FSD imports, component ownership, CSS tokens and line limits in ${sourceFiles.size} files.`,
  );
}
