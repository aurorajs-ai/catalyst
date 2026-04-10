/**
 * Publish frontend application template to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node packager/frontend/application.mjs
 */
import fse from 'fs-extra';
import globby from 'globby';
import { SyntaxKind } from 'ts-morph';
import * as codeWriter from '../lib/code-writer.mjs';
import { ImportDriver } from '../lib/import-driver.mjs';
import { cleanPublish, cleanSourceDirectory, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/frontend/application';

// ── Reusable functions ──────────────────────────────────────
async function copyApplication() {
  const files = await globby(
    [
      '**/*',
      '.claude/**',
      '.vscode/**',
      '!coverage/**',
      '!dist/**',
      '!node_modules/**',
      '!src/public/i18n/iam/**',
      '!src/app/domains/admin/bounded-contexts/iam/**',
      '.editorconfig',
      '.gitignore',
      '.postcssrc.json',
    ],
    { cwd: '.', dot: true },
  );

  for (const file of files) {
    await fse.copy(file, `${PUBLISH}/${file}`);
  }
  console.log(`✓ Copied ${files.length} application files`);
}

async function editPackageJson() {
  const pkg = await fse.readJson('package.json');

  pkg.dependencies['@aurorajs.dev/core-front'] = '^1.0.09';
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

  // export default [...] — get the default export array
  const defaultExport = sourceFile.getExportAssignment((e) => !e.isExportEquals());
  const routesArray = defaultExport.getExpression();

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
  const navMainArray = navMainProp.getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);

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

function cleanAuroraProvider() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app',
    'aurora.provider.ts',
  ]);

  const provideAurora = sourceFile.getVariableDeclarationOrThrow('provideAurora');
  const provideAuroraFunction = provideAurora.getInitializerIfKindOrThrow(SyntaxKind.ArrowFunction);
  const returnFunction = provideAuroraFunction.getDescendantsOfKind(SyntaxKind.ReturnStatement)[0];
  const returnArray = returnFunction.getDescendantsOfKind(SyntaxKind.ArrayLiteralExpression)[0];

  // change source of UserMetaStorageService
  codeWriter.removeImport(sourceFile, 'app/modules/admin/apps/iam');
  codeWriter.changeProviderArray(
    returnArray,
    'UserMetaStorageService',
    'UserMetaStorageLocalStorageAdapterService',
  );

  // change IamService
  codeWriter.removeImport(sourceFile, './modules/azure-ad/iam-azure-ad-adapter.service');
  codeWriter.changeProviderArray(returnArray, 'IamService', 'IamMockAdapterService');

  // add EnvironmentsInformationMockAdapterService
  codeWriter.addArrayItem(
    returnArray,
    `
{
    provide : EnvironmentsInformationService,
    useClass: EnvironmentsInformationMockAdapterService
}`,
  );

  ImportDriver.createImportItems(sourceFile, '@core/auth', ['AuthGuard']);

  // add AuthenticationDisabledAdapterGuard
  codeWriter.addArrayItem(
    returnArray,
    `
{
    provide : AuthGuard,
    useClass: AuthenticationDisabledAdapterGuard
}`,
  );

  // add AuthorizationDisabledService
  codeWriter.addArrayItem(
    returnArray,
    `
{
    provide : AuthorizationService,
    useClass: AuthorizationDisabledService
}`,
  );

  sourceFile.saveSync();
  console.log('✓ Cleaned aurora.provider.ts');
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
    sourceFile.saveSync();
  }
  console.log('✓ Cleaned environment files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyApplication();
await editPackageJson();
cleanAppRoutes(['iam']);
cleanAdminNavigation([{ importPath: './bounded-contexts/iam', spreadName: 'iamNavigation' }]);
cleanAppResolvers();
cleanAuroraProvider();
cleanEnvironments();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Frontend application published successfully');
