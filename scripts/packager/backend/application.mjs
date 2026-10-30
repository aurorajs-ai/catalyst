/**
 * Publish backend application template to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/application.mjs
 */
import fg from 'fast-glob';
import fse from 'fs-extra';
import fs from 'node:fs';
import path from 'node:path';
import {
  applicationCopyExclusions,
  createSpecifierResolver,
  dropSpecsOfExcludedSubtrees,
  isBarrel,
  listBoundedContexts,
  pruneCompositionFile,
  pruneCrossBcRelations,
  readTsconfigAliases,
} from '../lib/bc-pruning.mjs';
import * as codeWriter from '../lib/code-writer.mjs';
import { ImportDriver } from '../lib/import-driver.mjs';
import { cleanPublish, cleanSourceDirectory, copyToCLI, mirrorPath } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/backend/application';

// A bounded context is a directory of `backend/src/@app/`; the application ships none of them.
const BOUNDED_CONTEXTS = listBoundedContexts('backend/src/@app');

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
      // `src/@app`, `src/@api`, `src/@bridges/providers` and the `@bridges/<bc>` / `@config/<bc>`
      // subtree of every bounded context, derived from the directories of `backend/src/@app/`.
      ...applicationCopyExclusions(BOUNDED_CONTEXTS),
      // BullMQ queue config for SAP integration; pulls @nestjs/bullmq, which
      // editPackageJson() strips from the published package.json. The barrel is
      // re-stubbed empty by stubBullmqConfig() so @config/index.ts keeps resolving.
      '!src/@config/bullmq',
      // framework-internal regression guard for NestJS DI precedence — not consumer-facing
      '!src/@aurora/modules/authentication/nestjs-provider-precedence.spec.ts',
      '!src/assets/**',
      // The CLI distributes schema definitions, never migrations: a project's history starts with
      // its own first `pnpm db:generate`. Shipping the reference-app migrations and procedures made
      // `db:migrate` fail on an empty database (the flat `000N_*.sql` and the 81 drizzle folders).
      '!src/database/migrations/**',
      '!src/database/procedures/**',
      '!src/i18n/**',
      '!.sops.yaml',
      '!test/acceptance/**',
      // Load measurements are reference-app only: they import bounded contexts that do not ship.
      '!test/load/**',
      '!vitest.config.load.ts',
      // The assistant contract suite is this repository's evaluation tool: it imports
      // `@app/tools/anthropic`, a package the application does not ship.
      '!test/assistant-contract/**',
      '!vitest.config.contract.ts',
      // The `tools` package ships its own composition point (`tools.mjs`); the application has no
      // assistant model to bind. The barrel export is pruned with it by `cleanCompositionFiles()`.
      '!src/@config/tools-assistant/**',
    ],
    { cwd: 'backend', dot: true },
  );

  for (const file of files) {
    await fse.copy(`backend/${file}`, `${PUBLISH}/${mirrorPath(file)}`);
  }
  console.log(`✓ Copied ${files.length} application files`);

  const dropped = dropSpecsOfExcludedSubtrees({
    rootDir: PUBLISH,
    boundedContexts: BOUNDED_CONTEXTS,
    aliases: readTsconfigAliases(`${PUBLISH}/tsconfig.json`),
  });
  for (const spec of dropped) console.log(`✓ Left out ${spec}: it imports a bounded context that does not ship`);
}

async function editVitestConfig() {
  // The default config also collects the contract suite's helper specs; the suite does not ship.
  const file = `${PUBLISH}/vitest.config.ts`;
  const config = await fse.readFile(file, 'utf8');
  const edited = config.replace(/^\s*'test\/assistant-contract\/\*\*\/\*\.spec\.ts',\n/m, '');
  if (edited === config) throw new Error('vitest.config.ts has no assistant-contract include to drop');
  await fse.writeFile(file, edited);
  console.log('✓ Edited vitest.config.ts');
}

function createDirectories() {
  fs.mkdirSync(`${PUBLISH}/src/@api`, { recursive: true });
  fs.openSync(`${PUBLISH}/src/@api/.gitkeep`, 'w');
  fs.mkdirSync(`${PUBLISH}/src/@app`, { recursive: true });
  fs.openSync(`${PUBLISH}/src/@app/.gitkeep`, 'w');
  console.log('✓ Created @api and @app placeholder directories');
}

function createMigrationsPlaceholder() {
  // `DrizzleMigrationsRunner` runs drizzle-orm `migrate()` at every boot, and `migrate()` calls
  // `readdirSync(migrationsFolder)`: an absent folder throws ENOENT. `drizzle-kit generate` only
  // creates it once there is a schema to diff, so the template ships it empty. The two flat
  // loaders (`src/database/{migrations,procedures}/`) return no rows when their folder is absent.
  fs.mkdirSync(`${PUBLISH}/src/database/migrations/drizzle`, { recursive: true });
  fs.closeSync(fs.openSync(`${PUBLISH}/src/database/migrations/drizzle/.gitkeep`, 'w'));
  console.log('✓ Created the empty drizzle migrations placeholder');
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
  // 4.5.0 — decouple-bounded-context-registration-from-iam. Every `<bc>.module.ts` provides a
  // `BoundedContextDeclaration`, a class exported from core-back since 4.5.0. On a core-back below
  // 4.5.0 the import does not resolve and the copied modules do not compile. New public surface,
  // hence the MINOR bump.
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
  pkg.dependencies['@aurorajs.dev/core-back'] = '^4.5.0';

  // remove auth-related dependencies
  delete pkg.dependencies['@bull-board/api'];
  delete pkg.dependencies['@nestjs/bullmq'];
  delete pkg.dependencies['bullmq'];

  // test/load and its config do not ship (see the exclusions above)
  delete pkg.scripts['test:load'];
  delete pkg.scripts['test:assistant-contract'];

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

/**
 * Prune every file that composes the application from bounded contexts: the root module, the
 * bridges module, the two Drizzle aggregators and every barrel (R2), then the cross-BC relation
 * entries whose tables left the schema (R3). No bounded-context name is written here: what goes is
 * whatever imports no longer resolve against the copied tree.
 */
function cleanCompositionFiles() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const rootDir = path.resolve(PUBLISH);
  const resolver = createSpecifierResolver({
    aliases: readTsconfigAliases(`${PUBLISH}/tsconfig.json`),
    fileExists: (relative) => fs.existsSync(path.join(rootDir, relative)),
  });

  const compositionRoles = [
    'src/app.module.ts',
    'src/@bridges/bridges.module.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ].map((relative) => project.getSourceFileOrThrow(path.join(rootDir, relative)));
  const barrels = project
    .getSourceFiles()
    .filter((sourceFile) => sourceFile.getFilePath().startsWith(`${rootDir}/src/`) && isBarrel(sourceFile));

  for (const sourceFile of [...compositionRoles, ...barrels]) {
    const pruned = pruneCompositionFile(sourceFile, { rootDir, resolver, pruneOrphanExports: true });
    if (sourceFile.getBaseName() === 'aurora-drizzle-schema.ts') pruneCrossBcRelations(sourceFile);
    if (!sourceFile.isSaved()) {
      sourceFile.saveSync();
      console.log(
        `✓ Pruned ${path.relative(rootDir, sourceFile.getFilePath())} (${pruned.length} names)`,
      );
    }
  }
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
createMigrationsPlaceholder();
stubBullmqConfig();
await editPackageJson();
await editVitestConfig();
await editNestCli();
cleanCompositionFiles();
cleanSharedModule();
cleanAuthenticationModule();
cleanAuthGuard();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Backend application published successfully');
