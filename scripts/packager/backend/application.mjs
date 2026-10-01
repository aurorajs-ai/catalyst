/**
 * Publish backend application template to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/application.mjs
 */
import fg from 'fast-glob';
import fse from 'fs-extra';
import fs from 'node:fs';
import * as codeWriter from '../lib/code-writer.mjs';
import { ImportDriver } from '../lib/import-driver.mjs';
import { cleanPublish, cleanSourceDirectory, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/backend/application';

// ── Reusable functions ──────────────────────────────────────
async function copyApplication() {
  const files = await fg(
    [
      '**/*',
      '.claude/**',
      '!.keys/**',
      '.gitignore',
      '!dist/**',
      '!logs/**',
      '!nest-cli.json',
      '!node_modules/**',
      '!package-lock.json',
      '!postman/**',
      '!public/**',
      '!src/@api/**',
      '!src/@app/**',
      '!src/@bridges/automation',
      '!src/@bridges/common',
      '!src/@bridges/fiscal',
      '!src/@bridges/iam',
      '!src/@bridges/o-auth',
      '!src/@bridges/partner',
      '!src/@bridges/providers',
      '!src/@bridges/sap-integration',
      '!src/@bridges/tools',
      // BullMQ queue config for SAP integration; pulls @nestjs/bullmq, which
      // editPackageJson() strips from the published package.json. The barrel is
      // re-stubbed empty by stubBullmqConfig() so @config/index.ts keeps resolving.
      '!src/@config/bullmq',
      // framework-internal regression guard for NestJS DI precedence — not consumer-facing
      '!src/@aurora/modules/authentication/nestjs-provider-precedence.spec.ts',
      '!src/assets/**',
      '!src/i18n/**',
      '!.sops.yaml',
      '!test/acceptance/**',
    ],
    { cwd: 'backend', dot: true },
  );

  for (const file of files) {
    await fse.copy(`backend/${file}`, `${PUBLISH}/${file}`);
  }
  console.log(`✓ Copied ${files.length} application files`);
}

function createDirectories() {
  fs.mkdirSync(`${PUBLISH}/src/@api`, { recursive: true });
  fs.openSync(`${PUBLISH}/src/@api/.gitkeep`, 'w');
  fs.mkdirSync(`${PUBLISH}/src/@app`, { recursive: true });
  fs.openSync(`${PUBLISH}/src/@app/.gitkeep`, 'w');
  console.log('✓ Created @api and @app placeholder directories');
}

function stubBullmqConfig() {
  // `@config/index.ts` re-exports `./bullmq`, but the real bullmq barrel pulls
  // SapQueueModule (and @nestjs/bullmq, stripped from package.json). The copy glob
  // excludes the whole `@config/bullmq` subtree, so ship an empty barrel here to keep
  // `export * from './bullmq'` resolvable in the published template.
  fs.mkdirSync(`${PUBLISH}/src/@config/bullmq`, { recursive: true });
  fs.writeFileSync(`${PUBLISH}/src/@config/bullmq/index.ts`, 'export {};\n');
  console.log('✓ Stubbed @config/bullmq with an empty barrel');
}

async function editPackageJson() {
  const pkg = await fse.readJson('backend/package.json');

  // Floor, not the workspace link: a scaffolded project resolves the published
  // package, so this must name the first MINOR that carries every core-back symbol
  // the copied sources reference. Raised per feature, at its source.
  //
  // 4.4.0 — i18n-table-search-and-sort. The generated `find`/`get`/`paginate` handlers of a
  // `table`-i18n module, and of a module with a relation into one, call
  // `CoreAddI18nConstraintService.rewriteI18nFieldReferences()`, and `DrizzleCriteria` compiles a
  // scoped to-many order into a correlated subquery. On a core-back below 4.4.0 the method does not
  // exist and the generated handlers do not compile. New public surface, hence the MINOR bump.
  //
  // 4.3.0 — i18n-table-through-relations. `CoreAddI18nConstraintService.add()` accepts a dotted
  // relation path (`'country.countryI18n'`) and walks or creates the intermediate relation nodes.
  // The generated read handlers of a module with a relation into an `i18nStrategy: table` target
  // call it with that nested path; on a core-back below 4.3.0 the dotted string is written as a
  // single root key, the companion relation is never loaded and the translated name reads null.
  // Same signature, new meaning of the second argument, hence the MINOR bump.
  //
  // 4.1.0 — add-encrypted-property-type. Registers the `encrypted` type handler (RSA/AES-GCM
  // hybrid encryption, masked on read, server-side decrypt via `Crypt.decryptWithAuroraPrivateKey`)
  // in `typeHandlers` and adds `'encrypted'` to `MASKED_PROPERTY_TYPES`. A scaffold pinned below
  // 4.1.0 resolves a core-back whose type-handler map has no `encrypted` entry, so the first
  // `encrypted` field in a generated schema fails fast at request time with an unregistered-type
  // error. Additive to the public surface, hence the MINOR bump.
  //
  // 4.0.0 — migrate-backend-to-nestjs-12-esm. @aurorajs.dev/core-back becomes
  // ESM-only (no dual CJS/ESM build), a BREAKING change to how the package is
  // consumed regardless of any type-level compatibility, hence the MAJOR bump. A
  // scaffold pinned below 4.0.0 would resolve a CommonJS core-back that cannot be
  // `require()`d from an ESM-flipped `backend/` (`"type": "module"`, `nodenext`) —
  // the scaffold's own `backend/package.json` template carries the same flip, so
  // the two must move together. `version` stays `3.0.0` at merge time (released
  // afterward via `pnpm release:core-back`, picking `major`); this pin is bumped
  // ahead of that release because a scaffolded app cannot install until it exists.
  //
  // 3.0.0 — mandatory-schema-decorator-operation. @ApplySchema/@Sanitize drop the
  // FieldSchema[] array-form parameter entirely and make `operation` a REQUIRED
  // option; every generated write handler now emits the object form unconditionally
  // (`@ApplySchema({ schema, operation: 'create' | 'update' })`). A scaffold pinned
  // below 3.0.0 resolves a core-back whose decorator still accepts the array form but
  // does not require `operation` on the object form — compile-compatible by
  // coincidence, not by contract, and it would silently miss the tightened
  // createOnly-through-relation guarantee this change exists for. Compile-time
  // BREAKING change to the decorators' public surface, hence the MAJOR bump.
  //
  // 2.5.0 — the createOnly + operation-aware sanitizeRecord option
  // (add-create-only-property-semantics, design D10). A generated update handler on an
  // aggregate declaring `createOnly` emits `@ApplySchema({ schema, operation: 'update' })`,
  // an option that does not exist before 2.5.0: 2.4.0 was published without this feature, so a
  // floor of ^2.4.0 would install a runtime that cannot type-check the generated update handlers.
  // (2.3.0 was the previous floor: the masked-property query guard
  // (guard-masked-properties-in-query-dsl). The mirrored `app.module.ts` passes
  // `maskedPropertySchemas` to `CoreModule.forRoot()` and the mirrored o-auth revoke/refresh
  // services call `unsafeAllowMaskedPropertyQuery`; neither exists in 2.2.2, so a scaffold on
  // that previous floor installed a core-back that could not type-check.
  // 2.2.0 was the floor before that: the first release whose FieldSchema accepts `readonly`,
  // which every generated *.field-schema.ts emits. Still satisfied — a caret floor only moves
  // forward.)
  pkg.dependencies['@aurorajs.dev/core-back'] = '^4.4.0';

  // remove auth-related dependencies
  delete pkg.dependencies['@bull-board/api'];
  delete pkg.dependencies['@nestjs/bullmq'];
  delete pkg.dependencies['bullmq'];

  // Remove auth-related devDependencies
  // delete pkg.devDependencies['****'];

  await fse.writeJson(`${PUBLISH}/package.json`, pkg, { spaces: 2 });
  console.log('✓ Edited package.json');
}

async function editNestCli() {
  const nestCli = await fse.readJson('backend/nest-cli.json');
  await fse.writeJson(`${PUBLISH}/nest-cli.json`, nestCli, { spaces: 2 });
  console.log('✓ Edited nest-cli.json');
}

function cleanAppModule() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app.module.ts',
  ]);

  // remove AuthorizationCodeModule
  codeWriter.removeImport(sourceFile, '@api/authorization-code/authorization-code.module.js');
  codeWriter.removeDecoratorProperty(
    sourceFile,
    'AppModule',
    'Module',
    'imports',
    'AuthorizationCodeModule',
  );

  // remove IamModule
  codeWriter.removeImport(sourceFile, '@api/iam/iam.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'IamModule');

  // remove OAuthModule
  codeWriter.removeImport(sourceFile, '@api/o-auth/o-auth.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'OAuthModule');

  // remove HubModule
  codeWriter.removeImport(sourceFile, '@api/hub/hub.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'HubModule');

  // No `@api/library` BC exists and app.module.ts imports no LibraryModule — nothing
  // left here for this script to remove.

  // remove DashboardModule (reference-app module, not part of the base template)
  codeWriter.removeImport(sourceFile, '@api/dashboard/dashboard.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'DashboardModule');

  // remove NorthwindModule (reference-app sample BC, not part of the base template)
  codeWriter.removeImport(sourceFile, '@api/northwind/northwind.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'NorthwindModule');

  // remove SapIntegrationModule (reference-app custom BC, not part of the base template)
  codeWriter.removeImport(sourceFile, '@api/sap-integration/sap-integration.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'SapIntegrationModule');

  // SapQueueModule now lives only inside sap-integration.module.ts's own `imports` (not
  // here) — removing SapIntegrationModule above already drops that whole file from the
  // copy, so app.module.ts itself has no SapQueueModule import or decorator entry to
  // remove. @config/bullmq stays excluded from the copy regardless (see
  // stubBullmqConfig()): @config/index.ts re-exports it, so the barrel needs a stub even
  // with no consumer left in app.module.ts.

  // remove PartnerModule (SAP integration companion BC, not part of the base template)
  codeWriter.removeImport(sourceFile, '@api/partner/partner.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'PartnerModule');

  // remove QueueManagerModule
  codeWriter.removeImport(sourceFile, '@api/queue-manager/queue-manager.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'QueueManagerModule');

  // remove ToolsModule
  codeWriter.removeImport(sourceFile, '@api/tools/tools.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'ToolsModule');

  // remove AutomationModule (workflow-capability BC, shipped with no scaffold, like `tools`)
  codeWriter.removeImport(sourceFile, '@api/automation/automation.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'AutomationModule');

  // remove FixtureModule (T-163 follow-up A — design D8: the fixture BC exists only to prove
  // framework capabilities end to end, has no business logic, and must never reach a scaffolded
  // app; removing it is explicitly reversible — deleting the BC plus a drop migration)
  codeWriter.removeImport(sourceFile, '@api/fixture/fixture.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'FixtureModule');

  // remove FiscalModule (reference-app BC, not part of the base template)
  codeWriter.removeImport(sourceFile, '@api/fiscal/fiscal.module.js');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'FiscalModule');

  // Currently no modules to remove in catalyst — placeholder for future use
  sourceFile.saveSync();
  console.log('✓ Cleaned app.module.ts');
}

function cleanSharedModule() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    '@aurora',
    'shared.module.ts',
  ]);

  // Remove HttpModule
  codeWriter.removeImport(sourceFile, '@nestjs/axios');
  codeWriter.removeDecoratorProperty(sourceFile, 'SharedModule', 'Module', 'imports', 'HttpModule');
  codeWriter.removeDecoratorProperty(sourceFile, 'SharedModule', 'Module', 'exports', 'HttpModule');

  // Disable auditing runner
  ImportDriver.createImportItems(sourceFile, '@aurorajs.dev/core-back', [
    'AuditingRunnerDisabledImplementationService',
  ]);
  codeWriter.changeProviderUseClass(
    sourceFile,
    'SharedModule',
    'Module',
    'providers',
    'AuditingRunner',
    'AuditingRunnerDisabledImplementationService',
  );

  // Lang provider selection needs no packager step: `@config/lang/lang.providers.ts`
  // (copied verbatim — @config is not excluded) is the ONE composition point that wires
  // CoreGetLangsService/CoreGetFallbackLangService to the JSON adapter. shared.module.ts
  // only spreads `langProviderBindings` — it carries no hardcoded
  // `{ provide: CoreGetLangsService, ... }` object for this script to swap.

  sourceFile.saveSync();
  console.log('✓ Cleaned shared.module.ts');
}

function cleanBridgesModule() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    '@bridges',
    'bridges.module.ts',
  ]);

  codeWriter.removeImport(sourceFile, '@api/automation/automation.module.js');
  codeWriter.removeImport(sourceFile, '@api/common/common.module.js');
  codeWriter.removeImport(sourceFile, '@api/iam/iam.module.js');
  codeWriter.removeImport(sourceFile, '@api/o-auth/o-auth.module.js');
  codeWriter.removeImport(sourceFile, '@api/partner/partner.module.js');
  codeWriter.removeImport(sourceFile, '@api/tools/tools.module.js');

  codeWriter.removeImport(sourceFile, '@bridges/automation/rules-engine/index.js');
  codeWriter.removeImport(sourceFile, '@bridges/automation/state-machine/index.js');
  codeWriter.removeImport(sourceFile, '@bridges/fiscal/geography/index.js');
  codeWriter.removeImport(sourceFile, '@bridges/iam/account-session/index.js');
  codeWriter.removeImport(sourceFile, '@bridges/iam/bounded-context/index.js');
  codeWriter.removeImport(sourceFile, '@bridges/iam/client/index.js');
  codeWriter.removeImport(sourceFile, '@bridges/iam/permission/index.js');
  codeWriter.removeImport(sourceFile, '@bridges/o-auth/application/index.js');
  codeWriter.removeImport(sourceFile, '@bridges/providers/index.js');
  codeWriter.removeImport(sourceFile, '@bridges/sap-integration/index.js');
  codeWriter.removeImport(sourceFile, '@bridges/tools/key-value/index.js');

  // The base template needs no cross-BC auth wiring: dropping the cache-invalidator bridge
  // (below) leaves every symbol this file reads from the `@aurora/modules` barrel unused, so
  // remove the whole import.
  codeWriter.removeImport(sourceFile, '@aurora/modules/index.js');

  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'imports', 'AuthenticationModule');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'imports', 'AutomationModule');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'imports', 'CommonModule');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'imports', 'IamModule');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'imports', 'OAuthModule');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'imports', 'PartnerModule');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'imports', 'ToolsModule');

  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'accessTokenStateReaderBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'accountCacheInvalidatorBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'accountLoaderBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'automationRulesEngineEvaluatorBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'automationRulesEngineRegistrarBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'automationStateMachineReaderBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'automationStateMachineRegistrarBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'automationStateMachineTransitionerBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'businessPartnerProjectorBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'credentialVerifierBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'fiscalGeographyReaderBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'iamAccountSessionRevokerBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'iamBoundedContextSeederBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'iamBoundedContextWriterBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'iamClientReaderBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'iamPermissionSeederBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'iamPermissionWriterBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'oAuthApplicationProvisionerBridge');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', 'toolsKeyValueConfigBridge');

  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'ACCESS_TOKEN_STATE_READER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'ACCOUNT_CACHE_INVALIDATOR');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'ACCOUNT_LOADER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'AUTOMATION_RULES_ENGINE_EVALUATOR');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'AUTOMATION_RULES_ENGINE_REGISTRAR');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'AUTOMATION_STATE_MACHINE_READER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'AUTOMATION_STATE_MACHINE_REGISTRAR');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'AUTOMATION_STATE_MACHINE_TRANSITIONER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'CREDENTIAL_VERIFIER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'FISCAL_GEOGRAPHY_READER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'IAM_ACCOUNT_SESSION_REVOKER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'IAM_BOUNDED_CONTEXT_SEEDER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'IAM_BOUNDED_CONTEXT_WRITER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'IAM_CLIENT_READER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'IAM_PERMISSION_SEEDER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'IAM_PERMISSION_WRITER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'OAUTH_APPLICATION_PROVISIONER');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'SAP_EVENT_PROJECTOR_TOKEN');
  codeWriter.removeDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', 'TOOLS_KEY_VALUE_CONFIG');

  sourceFile.saveSync();
  console.log('✓ Cleaned bridges.module.ts');
}

function cleanAuthenticationModule() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    '@aurora',
    'modules',
    'authentication',
    'authentication.module.ts',
  ]);

  // Add imports for the adapter class and the DI token
  ImportDriver.createImportItems(
    sourceFile,
    './infrastructure/strategies/local-provider/anonymous-account-loader.adapter.js',
    ['AnonymousAccountLoaderAdapter'],
  );
  ImportDriver.createImportItems(
    sourceFile,
    './infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.js',
    ['NullAccessTokenStateReaderAdapter'],
  );
  ImportDriver.createImportItems(sourceFile, './domain/ports/index.js', [
    'ACCESS_TOKEN_STATE_READER',
    'ACCOUNT_LOADER',
  ]);

  // Register the adapter class so NestJS can instantiate it
  codeWriter.addDecoratorPropertyItem(
    sourceFile,
    'AuthenticationModule',
    'Module',
    'providers',
    'AnonymousAccountLoaderAdapter',
  );

  // Bind the ACCOUNT_LOADER token to the adapter via useExisting
  codeWriter.addDecoratorPropertyItem(
    sourceFile,
    'AuthenticationModule',
    'Module',
    'providers',
    '{ provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter }',
  );

  // Same for ACCESS_TOKEN_STATE_READER: the scaffold has no o_auth_access_token table, so the
  // null reader fails closed (every bearer token is rejected by AccessTokenLivenessService).
  codeWriter.addDecoratorPropertyItem(
    sourceFile,
    'AuthenticationModule',
    'Module',
    'providers',
    'NullAccessTokenStateReaderAdapter',
  );
  codeWriter.addDecoratorPropertyItem(
    sourceFile,
    'AuthenticationModule',
    'Module',
    'providers',
    '{ provide: ACCESS_TOKEN_STATE_READER, useExisting: NullAccessTokenStateReaderAdapter }',
  );

  sourceFile.saveSync();
  console.log('✓ Patched authentication.module.ts with anonymous ACCOUNT_LOADER and null ACCESS_TOKEN_STATE_READER defaults');
}

function cleanAuthGuard() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    '@aurora',
    'decorators',
    'auth.decorator.ts',
  ]);

  ImportDriver.createImportItems(sourceFile, '@aurorajs.dev/core-back', [
    'AuthenticationDisabledAdapterGuard',
    'AuthorizationDisabledAdapterGuard',
  ]);

  codeWriter.removeImport(sourceFile, '@aurora/modules/index.js');
  codeWriter.removeCallExpressionArgument(sourceFile, 'UseGuards', 'AuthenticationJwtGuard');
  codeWriter.removeCallExpressionArgument(sourceFile, 'UseGuards', 'AuthorizationPermissionsGuard');
  codeWriter.addCallExpressionArgument(
    sourceFile,
    'UseGuards',
    'AuthenticationDisabledAdapterGuard',
  );
  codeWriter.addCallExpressionArgument(
    sourceFile,
    'UseGuards',
    'AuthorizationDisabledAdapterGuard',
  );

  sourceFile.saveSync();
  console.log('✓ Cleaned auth.decorator.ts');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyApplication();
createDirectories();
stubBullmqConfig();
await editPackageJson();
await editNestCli();
cleanAppModule();
cleanSharedModule();
cleanBridgesModule();
cleanAuthenticationModule();
cleanAuthGuard();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Backend application published successfully');
