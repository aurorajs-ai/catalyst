/**
 * Publish frontend application template to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/application.mjs
 */
import fg from 'fast-glob';
import fse from 'fs-extra';
import { SyntaxKind } from 'ts-morph';
import * as codeWriter from '../lib/code-writer.mjs';
import { cleanPublish, cleanSourceDirectory, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/frontend/application';

// ── Reusable functions ──────────────────────────────────────
async function copyApplication() {
  const files = await fg(
    [
      '**/*',
      '!.angular/**',
      '.claude/**',
      '.vscode/**',
      '!coverage/**',
      '!dist/**',
      '!node_modules/**',
      '!public/i18n/iam/**',
      '!public/i18n/o-auth/**',
      '!src/app/domains/admin/bounded-contexts/iam/**',
      '!src/app/domains/admin/bounded-contexts/o-auth/**',
      '.editorconfig',
      '.gitignore',
      '.postcssrc.json',
    ],
    { cwd: 'frontend', dot: true },
  );

  for (const file of files) {
    await fse.copy(`frontend/${file}`, `${PUBLISH}/${file}`);
  }
  console.log(`✓ Copied ${files.length} application files`);
}

async function editPackageJson() {
  const pkg = await fse.readJson('frontend/package.json');

  pkg.dependencies['@aurorajs.dev/core-front'] = '^1.0.9';
  pkg.dependencies['@aurorajs.dev/core-common'] = '^1.0.19';

  // remove auth-related dependencies
  delete pkg.devDependencies['ts-morph'];

  await fse.writeJson(`${PUBLISH}/package.json`, pkg, { spaces: 2 });
  console.log('✓ Edited package.json');
}

function cleanAppRoutes(pathsToRemove) {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app',
    'domains',
    'admin',
    'routes.ts',
  ]);

  // export default [...] satisfies Routes — unwrap the satisfies expression
  const defaultExport = sourceFile.getExportAssignment((e) => !e.isExportEquals());
  const expression = defaultExport.getExpression();
  // If wrapped in `satisfies`, get the inner expression; otherwise use directly
  const routesArray =
    expression.getKind() === SyntaxKind.SatisfiesExpression
      ? expression.getExpression()
      : expression;

  // First element is the root route object { path: '', children: [...] }
  const rootRoute = routesArray.getElements()[0];
  const childrenRoutes = rootRoute.getPropertyOrThrow('children');
  const childrenArray = childrenRoutes.getInitializerIfKindOrThrow(
    SyntaxKind.ArrayLiteralExpression,
  );

  codeWriter.removeItemsFromObjectArrayAccordPropertyValue(childrenArray, 'path', pathsToRemove);

  sourceFile.saveSync();
  console.log('✓ Cleaned routes.ts — removed paths:', pathsToRemove.join(', '));
}

/**
 * Remove navigation imports and spread entries from navigation-data.ts.
 * Each entry has an import like: import { iamNavigation } from './bounded-contexts/iam';
 * and a spread in navMain like: ...iamNavigation,
 *
 * @param navigations Array of objects with { importPath, spreadName }
 *   e.g. [{ importPath: './bounded-contexts/iam', spreadName: 'iamNavigation' }]
 */
function cleanAdminNavigation(navigations) {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app',
    'domains',
    'admin',
    'navigation-data.ts',
  ]);

  // Remove imports
  for (const { importPath } of navigations) {
    codeWriter.removeImport(sourceFile, importPath);
  }

  // Get navMain array: navigationData = () => ({ navMain: [...] })
  const navigationData = sourceFile.getVariableDeclarationOrThrow('navigationData');
  const arrowFn = navigationData.getInitializerIfKindOrThrow(SyntaxKind.ArrowFunction);
  const returnObj = arrowFn.getDescendantsOfKind(SyntaxKind.ObjectLiteralExpression)[0];
  const navMainProp = returnObj.getPropertyOrThrow('navMain');
  // navMain: [...] satisfies NavItem[] — the initializer is a SatisfiesExpression, not an array
  const navMainInitializer = navMainProp.getInitializer();
  const navMainArray =
    navMainInitializer.getKind() === SyntaxKind.SatisfiesExpression
      ? navMainInitializer.getExpression()
      : navMainInitializer;

  // Remove spread elements (e.g. ...iamNavigation)
  codeWriter.removeArrayItemsAccordValue(
    navMainArray,
    navigations.map(({ spreadName }) => `...${spreadName}`),
  );

  sourceFile.saveSync();
  console.log(
    '✓ Cleaned navigation-data.ts — removed:',
    navigations.map((n) => n.spreadName).join(', '),
  );
}

function cleanEnvironments() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);

  for (const envFile of [
    'environment.ts',
    'environment.prod.ts',
    'environment.local.ts',
    'environment.dev.ts',
  ]) {
    const sourceFile = codeWriter.createSourceFile(project, [
      PUBLISH,
      'src',
      'environments',
      envFile,
    ]);
    codeWriter.removeObjectProperty(sourceFile, 'environment', 'msEntraId');
    codeWriter.setNestedObjectProperty(
      sourceFile,
      'environment',
      ['api', 'graphql'],
      "'http://localhost:8080/graphql'",
    );
    codeWriter.setNestedObjectProperty(
      sourceFile,
      'environment',
      ['api', 'rest'],
      "'http://localhost:8080/api'",
    );
    sourceFile.saveSync();
  }
  console.log('✓ Cleaned environment files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyApplication();
await editPackageJson();
cleanAppRoutes(['iam', 'o-auth']);
cleanAdminNavigation([{ importPath: './bounded-contexts/iam', spreadName: 'iamNavigation' }]);
cleanEnvironments();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Frontend application published successfully');
