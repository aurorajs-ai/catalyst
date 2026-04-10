/**
 * Publish frontend application template to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node packager/frontend/application.mjs
 */
import fse from 'fs-extra';
import globby from 'globby';
import fs from 'node:fs';
import path from 'node:path';
import { SyntaxKind } from 'ts-morph';
import * as codeWriter from '../lib/code-writer.mjs';
import { ImportDriver } from '../lib/import-driver.mjs';
import { cleanPublish, cleanSourceDirectory } from '../lib/index.mjs';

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

function cleanAppRoutes() {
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

  // define paths to remove
  const pathsToRemove = ['iam'];

  codeWriter.removeItemsFromObjectArrayAccordPropertyValue(childrenArray, 'path', pathsToRemove);

  sourceFile.saveSync();
  console.log('✓ Cleaned routes.ts — removed paths:', pathsToRemove.join(', '));
}

function cleanAdminNavigation() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app',
    'modules',
    'admin',
    'admin.navigation.ts',
  ]);

  codeWriter.removeImport(sourceFile, '@apps/auditing/auditing.navigation');
  codeWriter.removeImport(
    sourceFile,
    '@apps/business-partner-portal/business-partner-portal.navigation',
  );
  codeWriter.removeImport(sourceFile, '@apps/common/common.navigation');
  codeWriter.removeImport(sourceFile, '@apps/iam/iam.navigation');
  codeWriter.removeImport(sourceFile, '@apps/message/message.navigation');
  codeWriter.removeImport(sourceFile, '@apps/o-auth/o-auth.navigation');
  codeWriter.removeImport(sourceFile, '@apps/queue-manager/queue-manager.navigation');
  codeWriter.removeImport(sourceFile, '@apps/support/support.navigation');
  codeWriter.removeImport(sourceFile, '@apps/tools/tools.navigation');
  codeWriter.removeImport(sourceFile, './kitchen-sink/kitchen-sink.navigation');

  const adminNavigation = sourceFile.getVariableDeclarationOrThrow('adminNavigation');
  const adminNavigationArray = adminNavigation.getInitializerIfKindOrThrow(
    SyntaxKind.ArrayLiteralExpression,
  );

  codeWriter.removeArrayItemsAccordValue(adminNavigationArray, [
    'auditingNavigation',
    'businessPartnerPortalNavigation',
    'commonNavigation',
    'iamNavigation',
    'oAuthNavigation',
    'queueManagerNavigation',
    'searchEngineNavigation',
    'kitchenSinkNavigation',
    'messageNavigation',
    'supportNavigation',
    'toolsNavigation',
  ]);

  sourceFile.saveSync();
  console.log('✓ Cleaned admin.navigation.ts');
}

function cleanAppResolvers() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app',
    'app.resolvers.ts',
  ]);

  codeWriter.removeImport(sourceFile, '@apps/message/inbox');

  const variableThatContainsAnonymousFunction =
    sourceFile.getVariableDeclarationOrThrow('initialDataResolver');
  const anonymousFunction = variableThatContainsAnonymousFunction.getInitializerIfKindOrThrow(
    SyntaxKind.ArrowFunction,
  );
  const variableToDelete = anonymousFunction.getVariableDeclarationOrThrow('inboxService');
  variableToDelete.remove();

  const returnStatement = variableThatContainsAnonymousFunction.getDescendantsOfKind(
    SyntaxKind.ReturnStatement,
  )[0];

  const pipeCall = returnStatement
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .find((call) => call.getExpression().getText().includes('pipe'));

  const forkJoinCall = pipeCall
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .find((call) => call.getExpression().getText().includes('forkJoin'));

  const argumentsForkJoinArray = forkJoinCall.getArguments()[0];
  for (const argument of argumentsForkJoinArray.getElements()) {
    if (argument.getText().includes('inboxService.checkMessagesInbox()')) {
      argumentsForkJoinArray.removeElement(argument);
    }
  }

  sourceFile.saveSync();
  console.log('✓ Cleaned app.resolvers.ts');
}

function cleanClassyComponent() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app',
    'layout',
    'layouts',
    'vertical',
    'classy',
    'classy.component.ts',
  ]);

  codeWriter.removeImport(sourceFile, '@apps/message');
  codeWriter.removeDecoratorProperty(
    sourceFile,
    'ClassyLayoutComponent',
    'Component',
    'imports',
    'MessageQuickViewComponent',
  );

  sourceFile.saveSync();
  console.log('✓ Cleaned classy.component.ts');
}

function cleanClassyTemplate() {
  const filePath = path.join(
    PUBLISH,
    'src',
    'app',
    'layout',
    'layouts',
    'vertical',
    'classy',
    'classy.component.html',
  );
  let html = fs.readFileSync(filePath, 'utf8');
  const tag = 'au-message-quick-view';
  const regex = new RegExp(`<${tag}[^>]*>(.*?)</${tag}>`, 'gs');
  html = html.replace(regex, '');
  fs.writeFileSync(filePath, html);
  console.log('✓ Cleaned classy.component.html');
}

function cleanUserComponent() {
  const filePath = path.join(
    PUBLISH,
    'src',
    'app',
    'layout',
    'common',
    'user',
    'user.component.html',
  );
  let html = fs.readFileSync(filePath, 'utf8');
  const regex =
    /<button\s+mat-menu-item\s+\[routerLink\]="\['settings', 'account'\]"\s*>\s*<mat-icon svgIcon="heroicons_outline:cog-8-tooth"><\/mat-icon>\s*<span>{{ t\('Settings'\) }}<\/span>\s*<\/button>/gi;
  html = html.replace(regex, '');
  fs.writeFileSync(filePath, html);
  console.log('✓ Cleaned user.component.html');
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

  // remove AzureModule
  codeWriter.removeImport(sourceFile, './modules/azure-ad/azure-ad.module');

  // remove MsalGuard
  codeWriter.removeImport(sourceFile, '@azure/msal-angular');

  // remove Azure AuthorizationService
  codeWriter.removeImport(sourceFile, './modules/azure-ad/authorization-azure-ad-adapter.service');
  codeWriter.deleteProviderArray(returnArray, 'AuthorizationService');

  // remove Azure AuthenticationService
  codeWriter.removeImport(sourceFile, './modules/azure-ad/authentication-azure-ad-adapter.service');
  codeWriter.changeProviderArray(
    returnArray,
    'AuthenticationService',
    'AuthenticationMockAdapterService',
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
    codeWriter.removeObjectProperty(sourceFile, 'environment', 'azureAd');
    sourceFile.saveSync();
  }
  console.log('✓ Cleaned environment files');
}

async function copyToCLI() {
  fs.rmSync(CLI_DEST, { recursive: true, force: true });
  await fse.copy(PUBLISH, CLI_DEST);
  console.log(`✓ Copied to ${CLI_DEST}`);
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyApplication();
await editPackageJson();
cleanAppRoutes();
cleanAdminNavigation();
cleanAppResolvers();
cleanClassyComponent();
cleanClassyTemplate();
cleanUserComponent();
cleanAuroraProvider();
cleanEnvironments();
await copyToCLI();
cleanPublish(PUBLISH);

console.log('\n🏁 Frontend application published successfully');
