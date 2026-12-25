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
  readTsconfigAliases,
} from '../lib/bc-pruning.mjs';
import * as codeWriter from '../lib/code-writer.mjs';
import { cleanPublish, cleanSourceDirectory, copyToCLI, mirrorPath } from '../lib/index.mjs';
import { loadScaffoldComposition, writeScaffoldComposition } from '../lib/scaffold-composition.mjs';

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
      // The developer's local env files hold live credentials; the scaffold's `.env` comes from
      // `templates/backend/env/`. Copying them is how a real key reached the npm tarball.
      '!.env',
      '!.env.*',
      '.gitignore',
      '!dist/**',
      '!logs/**',
      '!nest-cli.json',
      '!node_modules/**',
      '!package-lock.json',
      '!postman/**',
      // Local storage of the files uploaded through the running app (gitignored): never scaffold.
      '!private/**',
      '!public/**',
      // `src/@app`, `src/@api`, `src/@bridges/providers` and the `@bridges/<bc>` / `@config/<bc>`
      // subtree of every bounded context, derived from the directories of `backend/src/@app/`.
      ...applicationCopyExclusions(BOUNDED_CONTEXTS),
      // BullMQ queue config for SAP integration; pulls @nestjs/bullmq, which
      // editPackageJson() strips from the published package.json. The generated composition
      // (`writeScaffoldComposition`) ships an empty barrel so @config/index.ts keeps resolving.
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
      // Likewise the agent adapters: only `ToolsModule` reads them, and `@config/index.ts` does not.
      '!src/@config/tools-agent/**',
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

async function editPackageJson() {
  const pkg = await fse.readJson('backend/package.json');

  // Floor, not the workspace link: a scaffolded project resolves the published
  // package, so this must name the first MINOR that carries every core-back symbol
  // the copied sources reference. Raised per feature, at its source.
  //
  // 7.1.3 — T-527. `UploadScalar` validates synchronously; below it, an unauthenticated GraphQL
  // request with an invalid `Upload` value ends the Node process, and the storage-account e2e fails.
  // A PATCH in the floor on purpose: a project locked on 7.1.2 would otherwise keep it.
  //
  // 7.0.0 — add-transactional-data-auditing (T-459). The generated repositories inject
  // `AuditingWriter` and call `recordPivotLinks` / `deletingAggregateHook`; `AuditingRunner`,
  // `@Auditing()` and `AuditingMeta` no longer exist. Breaking, hence a MAJOR.
  //
  // 6.4.0 — add-request-context (T-458). The copied sources import `RequestContext` and
  // `WithSystemContext` (authentication guard, request-context middleware, the voice gateway, the
  // scheduled methods, the BullMQ producers and workers). Neither exists before 6.4.0, so a scaffold on
  // the previous floor would not type-check. Additive, hence a MINOR.
  //
  // 6.3.0 — add-read-only-mcp-server (T-467). The MCP server reads the optional `description` of a
  // `FieldSchemaScalar`, a property core-back declares since 6.3.0; below it the backend with the
  // `mcp` package does not compile (TS2339).
  //
  // 6.0.0 — reject-relations-undeclared-in-field-schema (T-357). `translateStatement` rejects a
  // relation that the FieldSchema does not declare, and the generated FieldSchema of an
  // `i18nStrategy: table` module declares its companion relation to satisfy that check. The floor
  // had stayed at 4.5.0 through 5.0.0 (the drizzle-orm 1.0.0-rc.5 two-step read), so a scaffolded
  // app resolved a 4.x runtime under sources built against the workspace copy. Queries that passed
  // before are now refused, hence the MAJOR bump.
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
  pkg.dependencies['@aurorajs.dev/core-back'] = '^7.1.3';

  // remove auth-related dependencies
  delete pkg.dependencies['@bull-board/api'];
  delete pkg.dependencies['@nestjs/bullmq'];
  delete pkg.dependencies['bullmq'];
  // MCP SDK: the `mcp` package declares it, so only a project that installs the package carries it.
  delete pkg.dependencies['@modelcontextprotocol/sdk'];

  // Apache-2.0 covers this repository, not the project a developer generates from it.
  pkg.license = 'UNLICENSED';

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
 * Prune every barrel that still re-exports a bounded context (R2). The composition files
 * (`app.module.ts`, the bridges, the Drizzle aggregators, ...) are not pruned: the CLI generator
 * renders them for an empty package set and `writeScaffoldComposition` writes them first, so a
 * barrel that re-exports one of them keeps resolving. No bounded-context name is written here:
 * what goes is whatever imports no longer resolve against the copied tree.
 *
 * @param {Record<string, string>} composition - The generated files, which are left alone.
 */
function cleanBarrels(composition) {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const rootDir = path.resolve(PUBLISH);
  const resolver = createSpecifierResolver({
    aliases: readTsconfigAliases(`${PUBLISH}/tsconfig.json`),
    fileExists: (relative) => fs.existsSync(path.join(rootDir, relative)),
  });

  const generated = new Set(Object.keys(composition).map((relative) => path.join(rootDir, relative)));
  const barrels = project
    .getSourceFiles()
    .filter(
      (sourceFile) =>
        sourceFile.getFilePath().startsWith(`${rootDir}/src/`) &&
        !generated.has(sourceFile.getFilePath()) &&
        isBarrel(sourceFile),
    );

  for (const sourceFile of barrels) {
    const pruned = pruneCompositionFile(sourceFile, { rootDir, resolver, pruneOrphanExports: true });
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

  // Lang provider selection needs no packager step: `@config/lang/lang.providers.ts`
  // (copied verbatim — @config is not excluded) is the ONE composition point that wires
  // CoreGetLangsService/CoreGetFallbackLangService to the JSON adapter. shared.module.ts
  // only spreads `langProviderBindings` — it carries no hardcoded
  // `{ provide: CoreGetLangsService, ... }` object for this script to swap.

  sourceFile.saveSync();
  console.log('✓ Cleaned shared.module.ts');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyApplication();
createDirectories();
createMigrationsPlaceholder();
await editPackageJson();
await editVitestConfig();
await editNestCli();
const { backend: composition, project } = await loadScaffoldComposition();
await writeScaffoldComposition(composition, PUBLISH);
// The monorepo's own project.composition.ts registers its project bounded contexts: the scaffold
// ships the empty one instead.
await writeScaffoldComposition(project.backend, PUBLISH);
console.log(`✓ Wrote ${Object.keys(composition).length} composition files from the CLI generator`);
cleanBarrels(composition);
cleanSharedModule();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Backend application published successfully');
