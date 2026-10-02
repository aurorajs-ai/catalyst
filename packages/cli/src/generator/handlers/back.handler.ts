/**
 * Back-end handler. Orchestrates server-side code generation: template emission (@app, @api,
 * postman, tests), ts-morph reference wiring, lockfile management, and YAML config persistence.
 */
import chalk from 'chalk';
import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageDefinition } from '../domain/config.js';
import type { GenerationContext, TemplateElement } from '../domain/model.js';
import type { PackageInstaller } from '../packages/package-installer.js';

import { API_CONTAINER, APP_CONTAINER } from '../domain/config.js';
import { getCustomFieldValueExcludedFiles } from '../domain/custom-field-value.js';
import { getI18nTableExcludedFiles } from '../domain/i18n-table.js';
import { buildPivotSchema } from '../domain/model.js';
import {
  getEnumProperties,
  getManyToManyRelationshipProperties,
  getTenantProperty,
  getValueObjectsProperties,
  hasI18nProperties,
  isOperationExcluded,
} from '../domain/property-filters.js';
import { isMaskedReadProperty } from '../domain/property-predicates.js';
import { getReadonlyPayloadTypesExcludedFiles } from '../domain/readonly-payload-types.js';
import { saveSchema } from '../domain/schema-loader.js';
import { CodeWriter } from '../engine/code-writer/code-writer.js';
import {
  generateContents,
  generateFromTemplate,
  type GenerateOptions,
  type GenerationResult,
} from '../engine/file-manager.js';
import { saveLockFiles } from '../engine/lock-file.js';
import {
  getBaseTemplatesDir,
  getTemplatesDir,
} from '../engine/template-engine.js';
import { toKebabCase } from '../utils/string-utils.js';
import {
  buildOptions,
  buildPropertyOptions,
  copyDirRecursive,
  ensureDir,
  logger,
} from './handler-utils.js';

/**
 * harden-generator-emission-contract (section 7, Defect C): `getRaw` executes
 * caller-supplied SQL, and record formatting (`formatRecord`) masks a field
 * ONLY when the OUTPUT row key literally equals the declared `FieldSchema`
 * property name (`if (!(field.name in result)) continue;`). A raw query can
 * alias the column away from that name — `SELECT token AS t` — and walk
 * straight past `@Format` untouched. This is the same alias-oracle class
 * `masked-property-query-guard` closed for the Query DSL by REJECTING the
 * reference outright; it cannot be closed the same way here because the
 * generator does not parse the caller's raw SQL and never will. `@Format` on
 * the `getRaw` handler template (see the sibling `.eta`) is therefore
 * consistency, not protection — DO NOT delete this guard as "redundant with
 * the decorator": the decorator is cosmetic here, this refusal is the actual
 * guarantee (design D9).
 *
 * Fail-fast, schema-first, mirrors `validateOperationNameCollision` (section
 * 3) and `validateGridMultiNotInDialog` (front.handler.ts): a pure function
 * over the schema, called FIRST in `generateBackModule`, so no file — not
 * even the first `@app` one — is written for an offending aggregate.
 *
 * Cost, measured rather than assumed: zero breakage in this repository — all
 * four aggregates declaring a masked property already list `getRaw` under
 * `excludedOperations`. It IS breaking for an external schema in that state.
 */
export function validateMaskedPropertyGetRawExclusion(
  schema: import('../domain/model.js').ModuleDefinitionSchema,
): void {
  const maskedProperty = (schema.aggregateProperties ?? []).find((property) =>
    isMaskedReadProperty(property),
  );
  if (!maskedProperty) return;
  if (isOperationExcluded(schema, 'getRaw')) return;

  throw new Error(
    `[masked-property-get-raw ERROR] ${schema.boundedContextName}/${schema.moduleName} declares a masked-on-read property ('${maskedProperty.name}', type '${maskedProperty.type}') and does not exclude 'getRaw'. getRaw executes caller-supplied SQL, and record formatting only masks a field when the output key equals the declared property name — an alias like 'SELECT ${maskedProperty.name} AS x' bypasses the mask entirely. Add 'getRaw' to the aggregate's excludedOperations in *.aurora.yaml, or drop the masked declaration, and regenerate.`,
  );
}

/**
 * Defect J (harden-generator-emission-contract, Judgment Day round 1 — new
 * defect, same family as Defect C): `isI18n: true` combined with a masked
 * (`secret`/`password`) property type silently disables masking entirely.
 * `property-mappers.ts::makeScalarEntry` re-types an `isI18n` field's
 * FieldSchema entry to `'jsonb'` under the (default) embedded i18n strategy —
 * the field persists as a per-locale map, and the DECLARED `secret`/`password`
 * type never reaches the FieldSchema at all. `@Format`'s masked-property check
 * matches on that declared type, so it no longer recognizes the field and
 * emits it, unmasked, in every locale. `i18nStrategy: 'table'` is unaffected:
 * there the field stays a plain scalar column, validated against its declared
 * type, exactly like a non-i18n masked property.
 *
 * Fail-fast, schema-first, same shape as `validateMaskedPropertyGetRawExclusion`
 * above: a pure function over the schema, called FIRST in `generateBackModule`.
 */
export function validateMaskedPropertyNotEmbeddedI18n(
  schema: import('../domain/model.js').ModuleDefinitionSchema,
): void {
  if ((schema.i18nStrategy ?? 'embedded') === 'table') return;

  const offender = (schema.aggregateProperties ?? []).find(
    (property) => property.isI18n && isMaskedReadProperty(property),
  );
  if (!offender) return;

  throw new Error(
    `[masked-property-i18n ERROR] ${schema.boundedContextName}/${schema.moduleName} declares '${offender.name}' as BOTH isI18n: true and type '${offender.type}'. Under the embedded i18n strategy the field-schema entry is re-typed to 'jsonb' for the per-locale map — the masked type declaration is silently discarded, so @Format's masked-property check no longer matches this field and it is emitted completely UNMASKED, in every locale. Remedy: drop isI18n from the property (a masked secret/password is not a user-facing translatable string), or set the module's i18nStrategy to 'table', where masking is preserved. Then regenerate.`,
  );
}

/**
 * add-tenant-scope-decorators, design D8: a `hasTenant: true` module whose
 * schema declares no tenant property (`tenantId` or `tenantIds`, matched by
 * {@link getTenantProperty}) would otherwise emit `@TenantConstraint()` /
 * `@TenantPolicy()` with no column to scope by — a filter over a column the
 * aggregate does not have, which is a runtime failure at best and a silently
 * unscoped read at worst. Fail-fast, schema-first, same shape as
 * `validateMaskedPropertyGetRawExclusion` above: a pure function over the
 * schema, called FIRST in `generateBackModule`, so no file is written for an
 * offending aggregate.
 */
export function validateTenantPropertyExists(
  schema: import('../domain/model.js').ModuleDefinitionSchema,
): void {
  if (!schema.hasTenant) return;
  if (getTenantProperty(schema.aggregateProperties ?? [])) return;

  throw new Error(
    `[tenant-property-missing ERROR] ${schema.boundedContextName}/${schema.moduleName} declares hasTenant: true but no tenant property was found (looked for 'tenantId' then 'tenantIds'). Add one of those properties to the aggregate, or set hasTenant: false, and regenerate.`,
  );
}

/**
 * add-tenant-scope-decorators, item A (extended by the upsert follow-up):
 * some operations have NO `constraint` argument in their generated signature,
 * so `@TenantConstraint()` has nothing to act on. `get-raw`'s signature is
 * `(account?, sql, timezone)` — phase 6 stripped its tenant plumbing entirely,
 * leaving a completely unscoped raw-SQL read. `upsert`'s signature carries
 * `@TenantPolicy()` over the incoming payload but no `constraint` slot for
 * the row the payload's key resolves to — a payload with a correct tenant
 * value can still take over an existing row that belongs to another tenant,
 * because nothing scopes the lookup itself. Both are silently unscoped in a
 * `hasTenant: true` module that forgets to exclude them.
 *
 * {@link TENANT_OPERATIONS_WITHOUT_CONSTRAINT} is the complete list of such
 * operations — the underlying reason ("no `constraint` argument to attach
 * `@TenantConstraint()` to") is what puts an operation on it, not the two
 * names themselves. A future operation with the same shape is one more entry
 * here, not a new validator.
 *
 * Mirrors `validateMaskedPropertyGetRawExclusion` exactly (same underlying
 * defect class: an operation bypasses a per-request enforcement mechanism
 * that every other operation carries): a pure function over the schema,
 * called FIRST in `generateBackModule`, so no file is written for an
 * offending aggregate. Deliberately does NOT re-validate that the tenant
 * property exists — {@link validateTenantPropertyExists} already aborts that
 * case, and duplicating the check here would just produce two errors for one
 * cause.
 */
const TENANT_OPERATIONS_WITHOUT_CONSTRAINT = ['getRaw', 'upsert'] as const;

export function validateTenantAwareNoConstraintOperationsExclusion(
  schema: import('../domain/model.js').ModuleDefinitionSchema,
): void {
  if (!schema.hasTenant) return;

  const tenantProperty = getTenantProperty(schema.aggregateProperties ?? []);
  if (!tenantProperty) return;

  for (const operation of TENANT_OPERATIONS_WITHOUT_CONSTRAINT) {
    if (isOperationExcluded(schema, operation)) continue;

    throw new Error(
      `[tenant-no-constraint-operation ERROR] ${schema.boundedContextName}/${schema.moduleName} declares hasTenant: true (tenant column '${tenantProperty.name}') and does not exclude '${operation}'. '${operation}'s generated signature carries no 'constraint' argument, so @TenantConstraint() has nothing to scope it with — the endpoint would operate completely unscoped by tenant. Add '${operation}' to the aggregate's excludedOperations in *.aurora.yaml, or drop hasTenant, and regenerate.`,
    );
  }
}

/**
 * Judgment-day round 1 (WARNING, both judges agreed): `hasTenant: true` unconditionally emits
 * `@CurrentAccount() account: IamAccount` on every write/read vertical (see the create resolver
 * template) with no `@Auth(...)` guard to populate `request.user` when `hasOAuth: false` — there
 * is no global `APP_GUARD` in `backend/src` to fall back on. Every request to every endpoint of
 * such a module then hits `resolveTenantScopedAccount`'s "no principal" branch and throws
 * `TenantScopeMisconfiguredError` (500), unconditionally: the module is generated cleanly but is
 * unusable end to end.
 *
 * Mirrors `validateTenantPropertyExists` exactly (same underlying defect class: `hasTenant: true`
 * declared without a precondition the mechanism actually needs): a pure function over the schema,
 * called FIRST in `generateBackModule`, so no file is written for an offending aggregate.
 */
export function validateTenantRequiresOAuth(
  schema: import('../domain/model.js').ModuleDefinitionSchema,
): void {
  if (!schema.hasTenant) return;
  if (schema.hasOAuth) return;

  throw new Error(
    `[tenant-requires-oauth ERROR] ${schema.boundedContextName}/${schema.moduleName} declares hasTenant: true but hasOAuth: false. Every tenant-scoped endpoint emits @CurrentAccount() with no @Auth(...) guard to populate it when hasOAuth is false, and this project wires no global APP_GUARD — every request would throw TenantScopeMisconfiguredError (500). Set hasOAuth: true, or drop hasTenant, and regenerate.`,
  );
}

export async function generateBackModule(
  ctx: GenerationContext,
  options: { hasTestingFiles?: boolean } = {},
): Promise<GenerationResult> {
  const { schema } = ctx;

  // 0. Masked-property + getRaw fail-fast (section 7, Defect C): hoisted
  // ahead of every emission step so "aborts BEFORE any file is written" is
  // literal.
  validateMaskedPropertyGetRawExclusion(schema);

  // 0a. Defect J (Judgment Day round 1, new defect, same family as C):
  // isI18n + masked type silently disables masking under the embedded i18n
  // strategy. Same hoisting rationale as 0 above.
  validateMaskedPropertyNotEmbeddedI18n(schema);

  // 0a-2. add-tenant-scope-decorators, design D8: same hoisting rationale —
  // a hasTenant: true module with no tenant property aborts before anything
  // is written.
  validateTenantPropertyExists(schema);

  // 0a-3. add-tenant-scope-decorators, item A (extended for upsert): same
  // hoisting rationale — a hasTenant: true module that does not exclude one
  // of TENANT_OPERATIONS_WITHOUT_CONSTRAINT (getRaw, upsert) aborts before
  // anything is written (neither operation's signature has a constraint
  // argument for @TenantConstraint() to scope).
  validateTenantAwareNoConstraintOperationsExclusion(schema);

  // 0a-4. Judgment-day round 1 (WARNING, both judges): a hasTenant: true
  // module with hasOAuth: false emits @CurrentAccount() with no @Auth(...)
  // guard to populate it — every request would 500. Same hoisting rationale.
  validateTenantRequiresOAuth(schema);

  // 0b. Judgment Day round 1 (SECURITY MEDIUM): the guards above only
  // checked `ctx.schema`. `generateAppPivotFiles`/`generateApiPivotFiles`
  // emit a FULL module from `buildPivotSchema(pivot)` — its own
  // `aggregateProperties` and `excludedOperations` — and a pivot column can
  // declare `type: secret` (Defect C) or `isI18n: true` on one (Defect J)
  // just as legally as a parent aggregate's. Run BOTH guards over every
  // many-to-many pivot too, before any emission (same hoisting rationale).
  for (const property of getManyToManyRelationshipProperties(
    schema.aggregateProperties ?? [],
  )) {
    if (property.relationship?.pivot) {
      const pivotSchema = buildPivotSchema(property.relationship.pivot);
      validateMaskedPropertyGetRawExclusion(pivotSchema);
      validateMaskedPropertyNotEmbeddedI18n(pivotSchema);
      validateTenantPropertyExists(pivotSchema);
      validateTenantAwareNoConstraintOperationsExclusion(pivotSchema);
      validateTenantRequiresOAuth(pivotSchema);
    }
  }

  const result: GenerationResult = {
    declaredSurfaceObligations: [],
    ignoredFiles: [],
    lockFiles: [],
    originFiles: [],
    patchedFiles: [],
  };

  // Steps 1-10 can abort mid-run: the REQUIRED-APPEND sentinel gate fires at
  // step 6/7, after steps 1-5 have already written every `@app`/`@api` file
  // (see `reportAbortedEmission` below for why the lock must still be
  // persisted when they do).
  let aborted = false;
  let abortError: unknown;

  try {
    // 1. Generate @app module files
    await generateAppFiles(ctx, result);

    // 2. Generate @app pivot files
    await generateAppPivotFiles(ctx, result);

    // 3. Generate @api files
    await generateApiFiles(ctx, result);

    // 4. Generate @api pivot files
    await generateApiPivotFiles(ctx, result);

    // 5. Generate additional API files
    await generateAdditionalApiFiles(ctx, result);

    // 6. Wire ts-morph references
    await addReferences(ctx, result);

    // 7. Wire pivot references
    await addPivotReferences(ctx, result);

    // 8. Optionally generate testing files
    if (options.hasTestingFiles) {
      await generateTestingFiles(ctx, result);
    }

    // 9. Generate postman files
    await generatePostmanFiles(ctx, result);

    // 10. Save YAML config
    saveSchema(schema);
  } catch (error) {
    aborted = true;
    abortError = error;
  }

  // 11. Write lock file — reached on BOTH paths (Judgment Day round 2,
  // finding 3). Skipping it on an abort left the lock carrying the PREVIOUS
  // hashes while the files from steps 1-5 were already new on disk, so the
  // next `--force` regen read every one of them as user-modified and emitted
  // a flood of bogus `.origin` proposals whose "current" side was the aborted
  // run's own output.
  //
  // A step-0 pre-check ("will any REQUIRED-APPEND be needed?") was measured
  // and rejected instead: the answer is not obtainable without the ts-morph
  // pass. `<bc>.relations.ts` needs `buildBcRelationsModuleEntry` plus the
  // three `upsertBcRelationsFile` anchors plus the formatter comparison; the
  // `@api`/`@app` module registrations only surface their probe as a text
  // delta from inside `ImportDriver`/`ArrayDriver`; and `upsertSpread`
  // reports "mutated" only once it has run against the AST. A pre-check
  // would therefore have to either duplicate all seven probes as text
  // heuristics — the exact duplication that made a collision guard drift
  // from `graphql.ts.eta` — or run the whole pass twice.
  saveLockFiles(
    toKebabCase(schema.boundedContextName),
    schema.moduleName,
    ctx.lockFiles,
    result.lockFiles,
    ctx.scope,
  );

  if (aborted) {
    reportAbortedEmission(schema, result);
    throw abortError;
  }

  return result;
}

/**
 * Names what a half-applied run already wrote before it aborted (Judgment Day
 * round 2, finding 3). The closing summary in `generate/index.ts` never runs
 * on an abort, so without this the operator is told only what FAILED — never
 * that steps 1-5 already landed files on disk.
 */
function reportAbortedEmission(
  schema: import('../domain/model.js').ModuleDefinitionSchema,
  result: GenerationResult,
): void {
  logger.log(
    '%s %s/%s aborted mid-run. Already written: %d file(s) rendered, %d shared file(s) patched in place, %d .origin file(s). The module lock has been updated to match what is on disk, so the next regeneration will not report those files as user-modified.',
    chalk.yellow.bold('[PARTIAL EMISSION]'),
    schema.boundedContextName,
    schema.moduleName,
    result.lockFiles.length,
    result.patchedFiles.length,
    result.originFiles.length,
  );
}

export async function newBackApp(
  appName: string,
  _flags: GenerationContext['flags'],
): Promise<void> {
  if (!appName)
    throw new Error('App name is required to create a back application');

  const src = join(getBaseTemplatesDir(), 'backend', 'application');
  if (!fs.existsSync(src)) {
    throw new Error(`Back application template not found at ${src}`);
  }

  copyDirRecursive(src, appName, true);
}

/**
 * Backend half of `catalyst add <package>`: copies the package's backend template trees into
 * `backend/` and runs its backend installer. Workspace validation is the caller's job
 * (`addPackage` checks every declared half before any copy).
 */
export async function addBackPackage(
  definition: PackageDefinition,
  flags: GenerationContext['flags'],
): Promise<string | undefined> {
  const { packageFolder } = definition;
  if (!packageFolder) throw new Error('Package folder is required');

  // O2 fix: resolve a single workspaceDir used for BOTH the copy destination
  // and the installer cwd.  The package template trees are laid out as
  // `packages/<pkg>/src/@api/...` (no `backend/` prefix), so copying into
  // workspaceDir lands `src/@api` next to the existing `src/` tree.
  const workspaceDir = 'backend';
  const monorepoRoot = process.cwd();
  const resolvedWorkspaceDir = join(monorepoRoot, workspaceDir);

  const force = flags.force ?? false;
  const allSkipped: string[] = [];

  if (definition.members && definition.members.length > 0) {
    // Meta-package: copy each member template tree into the workspace dir.
    for (const member of definition.members) {
      const memberSrc = join(
        getBaseTemplatesDir(),
        'backend',
        'packages',
        member,
      );
      if (!fs.existsSync(memberSrc)) {
        throw new Error(
          `Back package member folder "${member}" not found at ${memberSrc}`,
        );
      }

      const memberSkipped = copyDirRecursive(
        memberSrc,
        resolvedWorkspaceDir,
        force,
      );
      allSkipped.push(...memberSkipped);
    }
  } else {
    // Single-package: copy the package template tree (original behavior).
    const src = join(
      getBaseTemplatesDir(),
      'backend',
      'packages',
      packageFolder,
    );
    if (!fs.existsSync(src)) {
      throw new Error(
        `Back package folder "${packageFolder}" not found at ${src}`,
      );
    }

    const singleSkipped = copyDirRecursive(src, resolvedWorkspaceDir, force);
    allSkipped.push(...singleSkipped);
  }

  const installerMessage = await runPackageInstaller(
    packageFolder,
    workspaceDir,
    'aurora-back',
  );

  if (allSkipped.length > 0 && !force) {
    const skipNotice = `⚠ Skipped ${allSkipped.length} existing file(s): already installed or customised. --force overwrites them, your changes included.`;
    return installerMessage ? `${installerMessage}\n${skipNotice}` : skipNotice;
  }

  return installerMessage;
}

const execFileAsync = promisify(execFile);

async function runPackageInstaller(
  packageName: string,
  workspaceDir: string,
  workspaceFilter: string,
): Promise<string | undefined> {
  const __dirname = fileURLToPath(new URL('.', import.meta.url));
  const installModulePath = join(
    __dirname,
    '..',
    'packages',
    'installers',
    `${packageName}.js`,
  );

  if (!fs.existsSync(installModulePath)) return;

  const mod = (await import(installModulePath)) as {
    default: PackageInstaller;
  };
  const installer = mod.default;

  const monorepoRoot = process.cwd();
  const cwd = join(monorepoRoot, workspaceDir);
  const tsConfigFilePath = join(cwd, 'tsconfig.json');

  const project = new Project({
    manipulationSettings: {
      indentationText: IndentationText.TwoSpaces,
      newLineKind: NewLineKind.LineFeed,
      quoteKind: QuoteKind.Single,
      usePrefixAndSuffixTextForRename: false,
      useTrailingCommas: false,
    },
    tsConfigFilePath,
  });

  const exec = async (cmd: string, args: string[]): Promise<void> => {
    await execFileAsync(cmd, args, { cwd });
  };

  const install = async (
    packages: string[],
    opts?: { dev?: boolean },
  ): Promise<void> => {
    const devFlag = opts?.dev ? ['-D'] : [];
    await execFileAsync(
      'pnpm',
      ['--filter', workspaceFilter, 'add', ...devFlag, ...packages],
      { cwd: monorepoRoot },
    );
  };

  const sourceFile = (...segments: string[]) => {
    const filePath = join(cwd, 'src', ...segments);
    return project.addSourceFileAtPath(filePath);
  };

  // Same factory as the frontend installer context: the registration primitives read only the
  // bounded-context and aggregate names, so the schema-derived fields are inert placeholders.
  const srcDirectory = `${workspaceDir}/src`;
  const codeWriterFor = (boundedContextName: string): CodeWriter =>
    new CodeWriter({
      aggregateName: '',
      apiDirectory: API_CONTAINER,
      appDirectory: APP_CONTAINER,
      boundedContextName,
      hasI18n: false,
      logger,
      moduleName: '',
      moduleNames: '',
      srcDirectory,
    });

  return installer({ codeWriterFor, cwd, exec, install, project, sourceFile });
}

export async function generateAppFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  if (schema.excludedFiles?.includes('src/@app/**')) return;

  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);
  const outputBase = join(ctx.baseDir, 'src', APP_CONTAINER, bcKebab);
  ensureDir(ctx.baseDir, join('src', APP_CONTAINER, bcKebab));

  const options = buildOptions(ctx.schema, ctx);
  // hasCustomFields (design.md D2, add-custom-fields change): skip the
  // custom-field-value satellite schema file entirely for modules that have
  // not opted in — generateContents() would otherwise write it as a
  // near-empty stub (only the header comment survives its internal
  // `<% if %>` guard) for EVERY module, breaking the "no flag -> no change"
  // non-breaking contract at the file-tree level.
  options.excludedFiles = [
    ...(options.excludedFiles ?? []),
    ...getCustomFieldValueExcludedFiles(schema),
    ...getI18nTableExcludedFiles(schema),
    // non-editable-field-codegen (design.md D5, tasks.md 3.7): same gate —
    // the internal service payload-types file is only meaningful for an
    // aggregate that declares at least one `readOnly: true` property.
    ...getReadonlyPayloadTypesExcludedFiles(schema),
  ];

  await generateFromTemplate(
    logger,
    'backend/@app' as TemplateElement,
    outputBase,
    '',
    options,
    result,
  );

  // Value objects per property
  const templatesDir = getTemplatesDir();
  for (const property of getValueObjectsProperties(
    schema.aggregateProperties,
  )) {
    const typePath = join(
      templatesDir,
      'backend',
      'value-object',
      property.type,
    );
    if (!fs.existsSync(typePath)) continue;
    // eslint-disable-next-line no-await-in-loop
    await generateContents(
      logger,
      typePath,
      outputBase,
      join(modKebab, 'domain', 'value-objects'),
      buildPropertyOptions(options, property),
      result,
    );
  }

  // Enum types per enum property
  for (const property of getEnumProperties(schema.aggregateProperties)) {
    const enumPath = join(templatesDir, 'backend', 'types', 'enum');
    if (!fs.existsSync(enumPath)) continue;
    // eslint-disable-next-line no-await-in-loop
    await generateContents(
      logger,
      enumPath,
      outputBase,
      join(modKebab, 'domain', 'types'),
      buildPropertyOptions(options, property),
      result,
    );
  }
}

async function generateAppPivotFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  if (!Array.isArray(schema.aggregateProperties)) return;

  const templatesDir = getTemplatesDir();

  for (const property of getManyToManyRelationshipProperties(
    schema.aggregateProperties,
  )) {
    if (!property.relationship?.pivot) continue;

    const { pivot } = property.relationship;
    const pivotBcKebab = toKebabCase(pivot.boundedContextName);
    const pivotModKebab = toKebabCase(pivot.moduleName);
    const pivotOutputBase = join(
      ctx.baseDir,
      'src',
      APP_CONTAINER,
      pivotBcKebab,
    );
    ensureDir(ctx.baseDir, join('src', APP_CONTAINER, pivotBcKebab));

    const pivotSchema = buildPivotSchema(pivot);
    const pivotOpts = buildOptions(pivotSchema, ctx);
    // hasCustomFields: pivot (many-to-many join) tables never opt in
    // (buildPivotSchema never sets the MODULE-level flag — design.md D2
    // excludes pivots), so this is always an exclusion for pivot generation.
    // readonly is DIFFERENT: it is a PER-PROPERTY flag, and a pivot's own
    // properties CAN declare it (add-create-only-property-semantics taught
    // the loader to validate/normalize readOnly/createOnly inside a pivot's
    // aggregateProperties too — schema-loader.ts's
    // validateAndNormalizePropertyFlags recursion). So
    // getReadonlyPayloadTypesExcludedFiles(pivotSchema) is NOT always an
    // exclusion here — it reads pivotSchema.aggregateProperties itself and
    // only excludes the file when none of them declare readOnly.
    pivotOpts.excludedFiles = [
      ...(pivotOpts.excludedFiles ?? []),
      ...getCustomFieldValueExcludedFiles(pivotSchema),
      ...getI18nTableExcludedFiles(pivotSchema),
      ...getReadonlyPayloadTypesExcludedFiles(pivotSchema),
    ];

    // Pivots only need module-level files; targeting the module subdirectory directly
    // avoids duplicating BC-level seed/index for the same bounded context.
    // eslint-disable-next-line no-await-in-loop
    await generateFromTemplate(
      logger,
      'backend/@app/__module_name__' as TemplateElement,
      join(pivotOutputBase, toKebabCase(pivot.moduleName)),
      '',
      pivotOpts,
      result,
    );

    for (const pivotProp of getValueObjectsProperties(
      pivot.aggregateProperties,
    )) {
      const typePath = join(
        templatesDir,
        'backend',
        'value-object',
        pivotProp.type,
      );
      if (!fs.existsSync(typePath)) continue;
      // eslint-disable-next-line no-await-in-loop
      await generateContents(
        logger,
        typePath,
        pivotOutputBase,
        join(pivotModKebab, 'domain', 'value-objects'),
        buildPropertyOptions(pivotOpts, pivotProp),
        result,
      );
    }

    for (const pivotProp of getEnumProperties(pivot.aggregateProperties)) {
      const enumPath = join(templatesDir, 'backend', 'types', 'enum');
      if (!fs.existsSync(enumPath)) continue;
      // eslint-disable-next-line no-await-in-loop
      await generateContents(
        logger,
        enumPath,
        pivotOutputBase,
        join(pivotModKebab, 'domain', 'types'),
        buildPropertyOptions(pivotOpts, pivotProp),
        result,
      );
    }
  }
}

export async function generateApiFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  if (schema.excludedFiles?.includes('src/@api/**')) return;

  const bcKebab = toKebabCase(schema.boundedContextName);
  const outputBase = join(ctx.baseDir, 'src', API_CONTAINER, bcKebab);
  ensureDir(ctx.baseDir, join('src', API_CONTAINER, bcKebab));

  const options = buildOptions(ctx.schema, ctx);
  // hasCustomFields: see the matching comment in generateAppFiles above —
  // same rationale, this time for the @api resolver stub template.
  options.excludedFiles = [
    ...(options.excludedFiles ?? []),
    ...getCustomFieldValueExcludedFiles(schema),
    ...getI18nTableExcludedFiles(schema),
  ];
  await generateFromTemplate(
    logger,
    'backend/@api' as TemplateElement,
    outputBase,
    '',
    options,
    result,
  );
}

async function generateApiPivotFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  if (!Array.isArray(schema.aggregateProperties)) return;

  for (const property of getManyToManyRelationshipProperties(
    schema.aggregateProperties,
  )) {
    if (!property.relationship?.pivot) continue;

    const { pivot } = property.relationship;
    const pivotBcKebab = toKebabCase(pivot.boundedContextName);
    const pivotOutputBase = join(
      ctx.baseDir,
      'src',
      API_CONTAINER,
      pivotBcKebab,
    );
    ensureDir(ctx.baseDir, join('src', API_CONTAINER, pivotBcKebab));

    const pivotSchema = buildPivotSchema(pivot);
    const pivotOpts = buildOptions(pivotSchema, ctx);
    // hasCustomFields: pivots never opt in — see generateAppPivotFiles above.
    pivotOpts.excludedFiles = [
      ...(pivotOpts.excludedFiles ?? []),
      ...getCustomFieldValueExcludedFiles(pivotSchema),
      ...getI18nTableExcludedFiles(pivotSchema),
    ];

    // eslint-disable-next-line no-await-in-loop
    await generateFromTemplate(
      logger,
      'backend/@api' as TemplateElement,
      pivotOutputBase,
      '',
      pivotOpts,
      result,
    );
  }
}

async function generateAdditionalApiFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  if (!schema.additionalApis?.length) return;

  const bcKebab = toKebabCase(schema.boundedContextName);
  const apiOutputBase = join(ctx.baseDir, 'src', API_CONTAINER, bcKebab);
  const appOutputBase = join(ctx.baseDir, 'src', APP_CONTAINER, bcKebab);
  const templatesDir = getTemplatesDir();
  const additionalApiPath = join(templatesDir, 'backend', 'additional-@api');
  const additionalAppPath = join(templatesDir, 'backend', 'additional-@app');

  const baseOpts = buildOptions(ctx.schema, ctx);

  for (const api of schema.additionalApis) {
    const options: GenerateOptions = {
      ...baseOpts,
      currentAdditionalApi: api,
    };

    // controllers & resolvers → @api
    if (fs.existsSync(additionalApiPath)) {
      // eslint-disable-next-line no-await-in-loop
      await generateContents(
        logger,
        additionalApiPath,
        apiOutputBase,
        '',
        options,
        result,
      );
    }

    // handler → @app
    if (fs.existsSync(additionalAppPath)) {
      // eslint-disable-next-line no-await-in-loop
      await generateContents(
        logger,
        additionalAppPath,
        appOutputBase,
        '',
        options,
        result,
      );
    }
  }
}

async function generateTestingFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const templatesDir = getTemplatesDir();
  const testPath = join(templatesDir, 'backend', 'test');
  if (!fs.existsSync(testPath)) return;

  const options = buildOptions(ctx.schema, ctx);
  await generateContents(
    logger,
    testPath,
    ctx.baseDir,
    'test',
    options,
    result,
  );
}

async function generatePostmanFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  const bcKebab = toKebabCase(schema.boundedContextName);
  const postmanDir = join(ctx.baseDir, 'postman', bcKebab);
  ensureDir(ctx.baseDir, join('postman', bcKebab));

  const options = buildOptions(ctx.schema, ctx);
  await generateFromTemplate(
    logger,
    'backend/postman' as TemplateElement,
    postmanDir,
    '',
    options,
    result,
  );
}

async function addReferences(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  const srcDir = join(ctx.baseDir, 'src');

  const codeWriter = new CodeWriter({
    aggregateName: schema.aggregateName,
    apiDirectory: API_CONTAINER,
    appDirectory: join(APP_CONTAINER),
    boundedContextName: schema.boundedContextName.toLowerCase(),
    hasCustomFields: schema.hasCustomFields ?? false,
    hasI18n: hasI18nProperties(schema.aggregateProperties),
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    logger,
    moduleName: schema.moduleName.toLowerCase(),
    moduleNames: schema.moduleNames.toLowerCase(),
    srcDirectory: srcDir,
    verbose: ctx.flags.verbose,
  });

  await codeWriter.generateBackAppBoundedContextReferences(
    schema.aggregateProperties,
    schema.excludedFiles,
  );
  await codeWriter.declareBackApplicationItemsInModule();
  // successor of the SequelizeModule.forFeature model registration (D3):
  // upsert this module's pgTable into the per-BC relations assembly. The
  // relations file now lives at `@app/<bc>/` (F5 group 12.1) and imports the
  // pgTable from the module's OWN `@app/<bc>/<module>` output, so the gate
  // checks the `src/@app/**` exclusion (not `src/@api/**` — that gated the
  // file's OLD location, back when it lived under `@api/<bc>/`).
  if (!schema.excludedFiles?.includes('src/@app/**')) {
    await codeWriter.declareBackSchemaInBcRelations(schema);
  }

  await codeWriter.declareBackBoundedContextModuleInApplicationModule();
  await codeWriter.addSeedPermissions();

  result.patchedFiles.push(...codeWriter.getPatchedFilePaths());
  result.ignoredFiles.push(...codeWriter.getIgnoredFilePaths());
}

export async function addPivotReferences(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  if (!Array.isArray(schema.aggregateProperties)) return;

  const srcDir = join(ctx.baseDir, 'src');

  for (const property of getManyToManyRelationshipProperties(
    schema.aggregateProperties,
  )) {
    if (!property.relationship?.pivot) {
      throw new Error(
        `Pivot property is not defined in many-to-many relationship: ${property.name}`,
      );
    }

    const { pivot } = property.relationship;

    const codeWriter = new CodeWriter({
      aggregateName: pivot.aggregateName,
      apiDirectory: API_CONTAINER,
      appDirectory: join(APP_CONTAINER),
      boundedContextName: pivot.boundedContextName.toLowerCase(),
      hasI18n: hasI18nProperties(pivot.aggregateProperties),
      logger,
      moduleName: pivot.moduleName.toLowerCase(),
      moduleNames: pivot.moduleNames.toLowerCase(),
      srcDirectory: srcDir,
      verbose: ctx.flags.verbose,
    });

    // eslint-disable-next-line no-await-in-loop
    await codeWriter.generateBackAppBoundedContextReferences(
      pivot.aggregateProperties,
      schema.excludedFiles,
    );
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.declareBackApplicationItemsInModule();
    // the pivot is its own module (own pgTable) — it needs its own entry in
    // the SAME per-BC relations file (now at `@app/<bc>/`, F5 group 12.1) the
    // parent module's m2m entry references via `.through(r.<pivotKey>...)`.
    if (!schema.excludedFiles?.includes('src/@app/**')) {
      // eslint-disable-next-line no-await-in-loop
      await codeWriter.declareBackSchemaInBcRelations(buildPivotSchema(pivot));
    }

    // eslint-disable-next-line no-await-in-loop
    await codeWriter.declareBackBoundedContextModuleInApplicationModule();
    // complete-m2m-dialog-mode-emission (D3): seed the pivot's own CRUD
    // permissions, mirroring what `addReferences` already does for the
    // owning module (line above, `addReferences`). Without this, the pivot
    // module is generated with no seeded permissions and any endpoint
    // guarded by a pivot permission is unreachable.
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.addSeedPermissions();

    result.patchedFiles.push(...codeWriter.getPatchedFilePaths());
    result.ignoredFiles.push(...codeWriter.getIgnoredFilePaths());
  }

  // Judgment Day round 1 (confirmed warning): a fresh `CodeWriter` per pivot
  // means two pivots that both patch the SAME shared file (e.g. both land in
  // `<bc>.relations.ts` or the BC seed) each report it independently — the
  // closing summary's count would then lie ("2 files patched" for one
  // actual file). Dedup at the result, the single place both loop
  // iterations and the caller's own `result.patchedFiles` converge.
  result.patchedFiles = [...new Set(result.patchedFiles)];
  result.ignoredFiles = [...new Set(result.ignoredFiles)];
}
