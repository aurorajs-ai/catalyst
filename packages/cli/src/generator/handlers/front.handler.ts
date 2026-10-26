/**
 * Front-end handler. Orchestrates client-side code generation: template-based file emission
 * (modules, translations, pivots), ts-morph reference wiring, and lockfile management.
 */

import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { IndentationText, NewLineKind, Project, QuoteKind } from 'ts-morph';

import type { PackageDefinition } from '../domain/config.js';
import type { GenerationContext, ModuleDefinitionSchema } from '../domain/model.js';
import type { FrontPackageInstaller } from '../packages/front-package-installer.js';

import {
  API_CONTAINER,
  APP_CONTAINER,
  DASHBOARD_CONTAINER,
  DASHBOARD_TRANSLATIONS,
  DETAIL_MODE,
} from '../domain/config.js';
import { buildPivotSchema } from '../domain/model.js';
import { getStandardOperationNames } from '../domain/operation-names.js';
import {
  getAdditionalApiMutations,
  getAdditionalApiQueries,
  getManyToManyRelationshipProperties,
  getPivotFrontendExcludedFiles,
  getPivotFrontendKeptFiles,
  hasFormTabsProperties,
  hasI18nProperties,
  isAllowFile,
  isDetailAvailable,
  isDetailComponentEmitted,
  isFormComponentEmitted,
  isListComponentEmitted,
  isOperationExcluded,
} from '../domain/property-filters.js';
import { loadSchema } from '../domain/schema-loader.js';
import { WidgetType } from '../domain/widget-type.js';
import { CodeWriter } from '../engine/code-writer/code-writer.js';
import {
  generateFromTemplate,
  type GenerationResult,
} from '../engine/file-manager.js';
import { saveLockFiles } from '../engine/lock-file.js';
import {
  getBaseTemplatesDir,
  getTemplatesDir,
} from '../engine/template-engine.js';
import { getClassNameAdditionalApi } from '../utils/additional-api.js';
import { toKebabCase, toPascalCase } from '../utils/string-utils.js';
import {
  buildOptions,
  copyDirRecursive,
  ensureDir,
  logger,
  mergeNavigationI18n,
} from './handler-utils.js';

export async function generateFrontModule(
  ctx: GenerationContext,
): Promise<GenerationResult> {
  const { schema } = ctx;
  const result: GenerationResult = {
    declaredSurfaceObligations: [],
    ignoredFiles: [],
    lockFiles: [],
    originFiles: [],
    patchedFiles: [],
  };

  // 0. GSME + dialog fail-fast (complete-m2m-dialog-mode-emission D1.2): hoisted
  // ahead of every emission step so "aborts BEFORE any file is written" is
  // literal — validateGridMultiNotInDialog no-ops when detailMode !== 'dialog'.
  validateGridMultiNotInDialog(schema);

  // 0a. string-list widgets edit a string[]: any other declared type fails
  // before a file is written, same hoisting rationale as above.
  validateStringListWidgets(schema);

  // 0b. static-graphql-documents: opCreate/opInsert operation-name collision
  // fail-fast — same hoisting rationale as above.
  validateOperationNameCollision(schema);

  // 1. Generate translation files
  await generateTranslationFiles(ctx, result);

  // 2. Generate front module files
  await generateModuleFiles(ctx, result);

  // 3. Generate module pivot files
  await generateModulePivotFiles(ctx, result);

  // 4. Wire ts-morph references
  await addReferences(ctx, result);

  // 5. Write lock file
  saveLockFiles(
    toKebabCase(schema.boundedContextName),
    schema.moduleName,
    ctx.lockFiles,
    result.lockFiles,
    ctx.scope,
  );

  return result;
}

export async function newFrontApp(
  appName: string,
  _flags: GenerationContext['flags'],
): Promise<void> {
  if (!appName)
    throw new Error('App name is required to create a front application');

  const src = join(getBaseTemplatesDir(), 'frontend', 'application');
  if (!fs.existsSync(src)) {
    throw new Error(`Front application template not found at ${src}`);
  }

  copyDirRecursive(src, appName, true);
}

const execFileAsync = promisify(execFile);

/**
 * Frontend half of `catalyst add <package>`: copies the package's frontend template trees into
 * `frontend/` and runs its frontend installer. Workspace validation is the caller's job
 * (`addPackage` checks every declared half before any copy).
 */
export async function addFrontPackage(
  definition: PackageDefinition,
  flags: GenerationContext['flags'],
): Promise<string | undefined> {
  const { packageFolder } = definition;
  if (!packageFolder) throw new Error('Package folder is required');

  // D2: resolve a single resolvedFrontendDir used for BOTH the copy destination
  // and the installer wiring. The CodeWriter methods join process.cwd() +
  // srcDirectory, so both must be aligned to the monorepo root.
  const monorepoRoot = process.cwd();
  const resolvedFrontendDir = join(monorepoRoot, 'frontend');

  const force = flags.force ?? false;
  const allSkipped: string[] = [];

  // A meta-package copies each member template tree; a single package copies its own.
  const isMetaPackage = Boolean(definition.members?.length);
  const folders = definition.members?.length ? definition.members : [packageFolder];

  for (const folder of folders) {
    const src = join(getBaseTemplatesDir(), 'frontend', 'packages', folder);
    if (!fs.existsSync(src)) {
      throw new Error(
        `Front package ${isMetaPackage ? 'member ' : ''}folder "${folder}" not found at ${src}`,
      );
    }

    allSkipped.push(...copyDirRecursive(src, resolvedFrontendDir, force));
  }

  // The package's bounded contexts ship their sidebar labels beside the template tree; the scaffold
  // dictionary is pruned to its own keys, so they are merged back (add-if-missing, never --force).
  for (const folder of folders) {
    mergeNavigationI18n(
      join(getBaseTemplatesDir(), 'frontend', 'navigation-i18n', folder),
      resolvedFrontendDir,
    );
  }

  const installerMessage = await runFrontPackageInstaller(packageFolder, resolvedFrontendDir);

  if (allSkipped.length > 0 && !force) {
    const skipNotice =
      `⚠ Skipped ${allSkipped.length} existing file(s): already installed or customised. --force overwrites them, your changes included.`;
    return installerMessage
      ? `${installerMessage}\n${skipNotice}`
      : skipNotice;
  }

  return installerMessage;
}

async function runFrontPackageInstaller(
  packageName: string,
  frontendDir: string,
): Promise<string | undefined> {
  const __dirname = fileURLToPath(new URL('.', import.meta.url));
  const installModulePath = join(
    __dirname,
    '..',
    'packages',
    'installers',
    'front',
    `${packageName}.js`,
  );

  if (!fs.existsSync(installModulePath)) return;

  const mod = (await import(installModulePath)) as {
    default: FrontPackageInstaller;
  };
  const installer = mod.default;

  const cwd = frontendDir;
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

  const sourceFile = (...segments: string[]) => {
    const filePath = join(cwd, 'src', ...segments);
    return project.addSourceFileAtPath(filePath);
  };

  // D3: codeWriterFor factory — builds a CodeWriter bound to a given BC.
  // The three reuse methods read only boundedContextName + srcDirectory;
  // supply inert placeholders for schema-derived fields they never touch.
  const srcDirectory = 'frontend/src';
  const codeWriterFor = (boundedContextName: string): CodeWriter =>
    new CodeWriter({
      aggregateName: '',
      apiDirectory: API_CONTAINER.replace('@', ''),
      appDirectory: APP_CONTAINER,
      boundedContextName,
      hasI18n: false,
      logger,
      moduleName: '',
      moduleNames: '',
      srcDirectory,
    });

  return installer({ codeWriterFor, cwd, exec, project, sourceFile, srcDirectory });
}

async function generateTranslationFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  const bcKebab = toKebabCase(schema.boundedContextName);
  const outputBase = join(ctx.baseDir, DASHBOARD_TRANSLATIONS, bcKebab);
  ensureDir(ctx.baseDir, join(DASHBOARD_TRANSLATIONS, bcKebab));

  const templatesDir = getTemplatesDir();
  const translationsPath = join(
    templatesDir,
    'frontend',
    'module-translations',
  );
  if (!fs.existsSync(translationsPath)) return;

  const options = buildOptions(ctx.schema, ctx);
  await generateFromTemplate(
    logger,
    'frontend/module-translations',
    outputBase,
    '',
    options,
    result,
  );
}

// Exported (like `generateAppFiles`/`generateApiFiles` in back.handler.ts) so
// file-tree emission gates (excludedFiles-driven presence/absence on disk)
// can be tested directly against a real temp-dir sandbox — see
// `test/generator/handlers/front-module-file-emission.test.ts`.
export async function generateModuleFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;

  // SPEC-15: validate grid-elements-manager targets BEFORE any file is written.
  // cliter dir is `process.cwd()/cliter/`, NOT `ctx.baseDir/cliter/` (baseDir is the output dir).
  validateGridElementsManagerTargets(schema, process.cwd());

  const bcKebab = toKebabCase(schema.boundedContextName);
  const outputBase = join(ctx.baseDir, 'src', DASHBOARD_CONTAINER, bcKebab);
  ensureDir(ctx.baseDir, join('src', DASHBOARD_CONTAINER, bcKebab));

  const options = buildOptions(ctx.schema, ctx);

  // `isFilePathAllowed` matches via `endsWith`, so the bare filename is enough —
  // the planner doesn't need the full target path.
  const modKebab = toKebabCase(schema.moduleName);
  if (schema.front?.detailMode === DETAIL_MODE.DIALOG) {
    // harden-generator-emission-contract (section 5, follow-up #7; amended
    // in the harden-generator-emission-contract follow-up review): with
    // `create` AND `updateById` both excluded there is no affordance left to
    // open the dialog (onNew()/onEdit() are both gated away in the list
    // template), so the embedded form the dialog would have hosted has no
    // consumer left either. `isFormComponentEmitted` is the SAME predicate
    // `features/index.ts.eta`'s barrel consumes — the two used to diverge
    // (the barrel only checked `excludedFiles`, missing this dialog/create/
    // updateById condition), producing a barrel that `export *`s a file the
    // generator never wrote.
    if (!isFormComponentEmitted(schema)) {
      options.excludedFiles = [
        ...(options.excludedFiles ?? []),
        `${modKebab}-form.component.ts`,
      ];
    }

    // SPEC-12: tabs are unsupported in dialog mode (space too limited).
    // The form template detects `detailMode === 'dialog'` and renders without `<hlm-tabs>`.
    if (hasFormTabsProperties(schema.aggregateProperties)) {
      console.warn(
        `[SPEC-12 warning] tabs declared on module ${schema.moduleName} with detailMode: dialog — tabs are ignored in dialog mode (space too limited). Render proceeds without tabs.`,
      );
    }
  }

  // `<MOD>_LIST_CONFIG` / `<MOD>_DETAIL_CONFIG` omit `queryPagination` /
  // `queryObject` when `paginate` / `findById` are excluded from `ui`, and the
  // composables the two components call require them: such a component would
  // not compile, so it is not written. The barrel consumes the same predicates.
  if (!isListComponentEmitted(schema)) {
    options.excludedFiles = [
      ...(options.excludedFiles ?? []),
      `${modKebab}-list.component.ts`,
    ];
  }

  // Dialog mode has no detail shell, so the predicate is false there too.
  if (!isDetailComponentEmitted(schema)) {
    options.excludedFiles = [
      ...(options.excludedFiles ?? []),
      `${modKebab}-detail.component.ts`,
    ];
  }

  // SPEC-15: skip form-embed unless `front.embedSupport: true`. The template throws without
  // the many-to-one back-reference, so excluding it for non-embedable modules avoids errors.
  if (schema.front?.embedSupport !== true) {
    options.excludedFiles = [
      ...(options.excludedFiles ?? []),
      `${modKebab}-form-embed.component.ts`,
    ];
  }

  // i18n translations UI (increment 1): the translations dropdown cell only
  // makes sense for modules with at least one `isI18n: true` field — the list
  // component only references it (and only the column that flexRenders it)
  // under `it.isI18n`. Non-i18n modules must not get an orphaned, unreferenced
  // file on disk.
  if (!hasI18nProperties(schema.aggregateProperties)) {
    options.excludedFiles = [
      ...(options.excludedFiles ?? []),
      `${modKebab}-list-translations-cell.component.ts`,
    ];
  }

  await generateFromTemplate(
    logger,
    'frontend/module',
    outputBase,
    '',
    options,
    result,
  );

  // Judgment Day round 1 (confirmed warning): when `isFormComponentEmitted`
  // turns false (dialog mode, both `create` and `updateById` excluded) and a
  // `<mod>-form.component.ts` is STILL sitting on disk — from before the
  // schema changed shape, or from a hand-written crash-recovery artifact —
  // nobody was told. The two real orphans this week
  // (`access-token-form.component.ts`, `refresh-token-form.component.ts`)
  // were found by hand. Reuses `emitOrphanPivotFilesWarning`'s exact
  // reporting shape — no parallel mechanism.
  if (!isFormComponentEmitted(schema)) {
    emitOrphanFormComponentWarning(schema, bcKebab, modKebab, outputBase);
  }
}

/**
 * Sibling of `emitOrphanPivotFilesWarning`, same reporting shape: when
 * `<mod>-form.component.ts` is no longer emitted but still exists on disk,
 * warn instead of leaving it to be found by hand.
 *
 * Judgment Day round 2 (finding 9): `isFormComponentEmitted` returns false for
 * TWO independent reasons and the message named only one of them. The author
 * who simply listed the file in `excludedFiles` was told their `detailMode`
 * and operation exclusions were to blame — a wrong diagnosis sends the reader
 * to the wrong part of the YAML. The cause is re-derived here from the same
 * predicate's own two branches.
 */
function emitOrphanFormComponentWarning(
  schema: ModuleDefinitionSchema,
  bcKebab: string,
  modKebab: string,
  outputBase: string,
): void {
  const formFile = `${modKebab}-form.component.ts`;
  const formPath = join(outputBase, modKebab, 'features', formFile);
  if (!fs.existsSync(formPath)) return;

  const excludedByFile = !isAllowFile(formFile, schema.excludedFiles);
  const reason = excludedByFile
    ? `the aggregate's \`excludedFiles\` matches \`${formFile}\``
    : isDetailAvailable(schema)
      ? '`front.detailMode: dialog` with both `create` and `updateById` excluded leaves no ' +
        'affordance to open the dialog this form would be embedded in'
      : '`findById` is excluded for the `ui` layer, which leaves no detail to open the ' +
        'dialog this form would be embedded in';

  console.warn(
    `[ORPHAN FORM COMPONENT] ${bcKebab}/${modKebab}/features/${formFile} — no longer generated: ` +
      `${reason}. Safe to delete if nothing else imports it.`,
  );
}

export async function generateModulePivotFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  if (!Array.isArray(schema.aggregateProperties)) return;

  // complete-m2m-dialog-mode-emission (D5): the pivot's frontend data-access
  // files (list-config/detail-config/graphql) exist only to feed the GSME
  // manager widget, which renders exclusively in view mode (declaring it in
  // dialog mode is now a generation error — see validateGridMultiNotInDialog).
  // In dialog mode the m2m relation is edited via a select-family widget
  // bound to the TARGET aggregate's own data-access, so the pivot frontend
  // files would be dead code.
  if (schema.front?.detailMode === DETAIL_MODE.DIALOG) return;

  for (const property of getManyToManyRelationshipProperties(
    schema.aggregateProperties,
  )) {
    if (!property.relationship?.pivot) continue;

    const { pivot } = property.relationship;
    const pivotBcKebab = toKebabCase(pivot.boundedContextName);
    const pivotOutputBase = join(
      ctx.baseDir,
      'src',
      DASHBOARD_CONTAINER,
      pivotBcKebab,
    );
    ensureDir(ctx.baseDir, join('src', DASHBOARD_CONTAINER, pivotBcKebab));

    // Pivot aggregates are NEVER first-class frontend subjects in Aurora —
    // they exist as backend storage and a typed surface for the manager
    // widget. Skip emission of UI components (list / detail / form / columns
    // / module barrel / resolvers) but keep data-access (list-config /
    // detail-config / graphql and its barrel) which the manager widget consumes.
    // The pass also walks the bounded-context templates; the BC barrel belongs
    // to the BC own modules, never to a pivot pass. `isPivot` tells the
    // data-access barrel to skip the resolvers export.
    const pivotOptions = buildOptions(buildPivotSchema(pivot), ctx);
    const pivotModKebab = toKebabCase(pivot.moduleName);
    pivotOptions.excludedFiles = [
      ...(pivotOptions.excludedFiles ?? []),
      ...getPivotFrontendExcludedFiles(pivotModKebab),
      `${pivotBcKebab}/index.ts`,
    ];
    pivotOptions.templateData = { ...pivotOptions.templateData, isPivot: true };

    // eslint-disable-next-line no-await-in-loop
    await generateFromTemplate(
      logger,
      'frontend/module',
      pivotOutputBase,
      '',
      pivotOptions,
      result,
    );

    emitOrphanPivotFilesWarning(
      pivotBcKebab,
      pivotModKebab,
      pivotOutputBase,
    );
  }
}

/**
 * Emit a `[ORPHAN PIVOT FILES]` warning listing pre-existing files at the
 * pivot's destination directory that are no longer generated by the codegen.
 * The codegen does NOT delete files automatically — the developer reviews the
 * list and runs `rm` manually.
 */
function emitOrphanPivotFilesWarning(
  pivotBcKebab: string,
  pivotModKebab: string,
  pivotOutputBase: string,
): void {
  const pivotDir = join(pivotOutputBase, pivotModKebab);
  if (!fs.existsSync(pivotDir)) return;

  const excluded = getPivotFrontendExcludedFiles(pivotModKebab);
  // Map the bare filenames in `excluded` to their actual locations under
  // `pivotDir` (features/* live in a subdirectory; columns.ts and index.ts
  // live at the pivot dir root).
  const orphanCandidates = excluded.map((file) => {
    if (
      file.endsWith('-list.component.ts') ||
      file.endsWith('-detail.component.ts') ||
      file.endsWith('-form.component.ts') ||
      file.endsWith('-form-embed.component.ts') ||
      file.endsWith('-list-actions-cell.component.ts')
    ) {
      return { file, path: join(pivotDir, 'features', file) };
    }

    if (file.endsWith('.resolvers.ts')) {
      return { file, path: join(pivotDir, 'data-access', file) };
    }

    // `<mod>/index.ts` names the module barrel at the pivot dir root.
    if (file === `${pivotModKebab}/index.ts`) {
      return { file, path: join(pivotDir, 'index.ts') };
    }

    return { file, path: join(pivotDir, file) };
  });

  const orphans = orphanCandidates.filter(({ path }) => fs.existsSync(path));
  if (orphans.length === 0) return;

  const kept = getPivotFrontendKeptFiles(pivotModKebab);
  const keptPresent = kept.filter((relativePath) =>
    fs.existsSync(join(pivotDir, relativePath)),
  );

  console.warn(
    `[ORPHAN PIVOT FILES] ${pivotBcKebab}/${pivotModKebab}/ — these files are no longer generated by the codegen. The aggregate is a pivot (auto-derived from a many-to-many relationship) and is not represented as a standalone module. Safe to delete:`,
  );
  for (const { file, path: filePath } of orphans) {
    const relativePath = filePath.startsWith(pivotDir + '/')
      ? filePath.slice(pivotDir.length + 1)
      : file;
    console.warn(`  ✗ ${relativePath}`);
  }

  for (const relativePath of keptPresent) {
    console.warn(`  ✓ ${relativePath} (KEEP — used by manager widget)`);
  }
}

async function safeCodeWriterRun(
  label: string,
  fn: () => Promise<void>,
): Promise<void> {
  try {
    await fn();
  } catch (error) {
    logger.log(`[code-writer] ${label} skipped: ${(error as Error).message}`);
  }
}

async function addReferences(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  const srcDir = join(ctx.baseDir, 'src');

  const codeWriter = new CodeWriter({
    aggregateName: schema.aggregateName,
    apiDirectory: APP_CONTAINER.replace('@', ''),
    appDirectory: join(APP_CONTAINER),
    boundedContextName: schema.boundedContextName.toLowerCase(),
    detailMode: schema.front?.detailMode,
    excludedOperations: schema.excludedOperations,
    hasI18n: hasI18nProperties(schema.aggregateProperties),
    logger,
    moduleName: schema.moduleName.toLowerCase(),
    moduleNames: schema.moduleNames.toLowerCase(),
    srcDirectory: srcDir,
    verbose: ctx.flags.verbose,
  });

  await safeCodeWriterRun('generateFrontRoutes', () => codeWriter.generateFrontRoutes());
  await safeCodeWriterRun('declareFrontBoundedContext', () =>
    codeWriter.declareFrontBoundedContext(),
  );
  await safeCodeWriterRun('generateFrontNavigation', () =>
    codeWriter.generateFrontNavigation(
      srcDir,
      schema.boundedContextName,
      schema.moduleName,
      schema.moduleNames,
      schema.front?.outlineIcon,
    ),
  );
  await safeCodeWriterRun('generateFrontIconsProviders', () =>
    codeWriter.generateFrontIconsProviders(srcDir, schema.boundedContextName),
  );
  await safeCodeWriterRun('registerBcAggregatorInNavMain', () =>
    codeWriter.registerBcAggregatorInNavMain(srcDir, schema.boundedContextName),
  );
  await safeCodeWriterRun('registerFrontNavigation', () =>
    codeWriter.registerFrontNavigation(),
  );
  await safeCodeWriterRun('generateFrontTranslations(en)', () =>
    codeWriter.generateFrontTranslations(schema.aggregateProperties, 'en'),
  );
  await safeCodeWriterRun('generateFrontTranslations(es)', () =>
    codeWriter.generateFrontTranslations(schema.aggregateProperties, 'es'),
  );
  await safeCodeWriterRun('generateFrontNavigationTranslation(en)', () =>
    codeWriter.generateFrontNavigationTranslation('en'),
  );
  await safeCodeWriterRun('generateFrontNavigationTranslation(es)', () =>
    codeWriter.generateFrontNavigationTranslation('es'),
  );

  result.patchedFiles.push(...codeWriter.getPatchedFilePaths());
  result.ignoredFiles.push(...codeWriter.getIgnoredFilePaths());

  // Judgment Day round 2 (finding 9): the back path already dedups here
  // (`addPivotReferences`). The front path builds exactly ONE `CodeWriter`
  // today, so the lists cannot collide yet — but the closing summary reads
  // BOTH paths through the same fields, and the day a second front writer
  // appears the count would silently start lying. Same two lines, same seam.
  result.patchedFiles = [...new Set(result.patchedFiles)];
  result.ignoredFiles = [...new Set(result.ignoredFiles)];
}

/**
 * SPEC-15: walks `aggregateProperties` for any `widget.type: grid-elements-manager`. For each
 * match, loads the target child YAML and verifies `front.embedSupport: true` (and
 * `front.detailMode: dialog`). Throws with a corrective-action message otherwise.
 * Dialog-in-dialog (parent detailMode: dialog + any grid-elements-manager) only warns,
 * because the detail shell isn't emitted in dialog mode anyway.
 */
export function validateGridElementsManagerTargets(
  schema: import('../domain/model.js').ModuleDefinitionSchema,
  cwd: string,
): void {
  const offenders = (schema.aggregateProperties ?? []).filter(
    (p) => p.widget?.type === WidgetType.GRID_ELEMENTS_MANAGER,
  );

  if (offenders.length === 0) return;

  // Dialog-in-dialog: warn but allow regen — the detail shell is excluded anyway.
  if (schema.front?.detailMode === DETAIL_MODE.DIALOG) {
    console.warn(
      `[SPEC-15 warning] Module ${schema.boundedContextName}/${schema.moduleName} declares widget.type: grid-elements-manager but uses detailMode: dialog. Dialog-in-dialog rejected — the widget will be skipped at codegen time.`,
    );
    return;
  }

  for (const prop of offenders) {
    const targetPath = prop.relationship?.modulePath;
    if (!targetPath) {
      throw new Error(
        `[SPEC-15 ERROR] ${schema.boundedContextName}/${schema.moduleName}.${prop.name} declares widget.type: grid-elements-manager but has no relationship.modulePath. The widget requires a relationship pointing to the child module.`,
      );
    }

    const [childBc, childMod] = targetPath.split('/');
    if (!childBc || !childMod) {
      throw new Error(
        `[SPEC-15 ERROR] ${schema.boundedContextName}/${schema.moduleName}.${prop.name} references invalid target modulePath '${targetPath}'. Expected format '<bc>/<mod>'.`,
      );
    }

    let childSchema: import('../domain/model.js').ModuleDefinitionSchema;
    try {
      childSchema = loadSchema(childBc, childMod, cwd);
    } catch (error) {
      throw new Error(
        `[SPEC-15 ERROR] ${schema.boundedContextName}/${schema.moduleName}.${prop.name} declares widget.type: grid-elements-manager pointing to ${targetPath}, but the target schema could not be loaded: ${(error as Error).message}`,
      );
    }

    if (childSchema.front?.embedSupport !== true) {
      throw new Error(
        `[SPEC-15 ERROR] ${schema.boundedContextName}/${schema.moduleName}.${prop.name} declares widget.type: grid-elements-manager but the target module ${targetPath} has not declared front.embedSupport: true. Add it to ${childMod}.aurora.yaml and regenerate the target module first (\`aurora generate front module --name=${targetPath}\`).`,
      );
    }

    // SPEC-15: embed mode reuses the list-component's dialog machinery (the +New button opens
    // a dialog containing the form-embed). The child MUST also declare detailMode: dialog.
    if (childSchema.front?.detailMode !== DETAIL_MODE.DIALOG) {
      throw new Error(
        `[SPEC-15 ERROR] ${schema.boundedContextName}/${schema.moduleName}.${prop.name} targets ${targetPath}, which declares front.embedSupport: true but NOT front.detailMode: dialog. Embed mode reuses dialog wiring; add front.detailMode: dialog to ${childMod}.aurora.yaml and regenerate.`,
      );
    }
  }
}

/**
 * complete-m2m-dialog-mode-emission (D1.2): `grid-select-multiple-elements`
 * (GSME) is a manager widget that renders as a `<section hlmCard>` in the
 * detail shell — a shell dialog-mode aggregates never emit (the detail
 * component is excluded via `excludedFiles` in `generateModuleFiles` above).
 * Declaring the widget on a `front.detailMode: 'dialog'` aggregate is
 * therefore a generation error (fail fast, schema-first): the codegen no
 * longer prints a warning and silently drops the widget, it aborts BEFORE any
 * file is written with an actionable message naming the offending property
 * and listing the two remedies. `generateFrontModule` calls this validator
 * FIRST, ahead of `generateTranslationFiles` and `generateModuleFiles`, so the
 * guarantee is literal — no file (not even a translation file) is written for
 * the offending aggregate. Mirrors the `[SPEC-15 ERROR]` fail-fast precedent
 * (`validateGridElementsManagerTargets` above).
 */
export function validateGridMultiNotInDialog(
  schema: import('../domain/model.js').ModuleDefinitionSchema,
): void {
  if (schema.front?.detailMode !== DETAIL_MODE.DIALOG) return;

  const offender = (schema.aggregateProperties ?? []).find(
    (p) => p.widget?.type === WidgetType.GRID_SELECT_MULTIPLE_ELEMENTS,
  );
  if (!offender) return;

  throw new Error(
    `[grid-select-multiple-elements ERROR] ${schema.boundedContextName}/${schema.moduleName}.${offender.name} declares widget.type: 'grid-select-multiple-elements' but uses front.detailMode: 'dialog'. This widget requires front.detailMode: 'view' — it renders as a manager section in the detail shell, which dialog mode does not emit. Use one of the many-to-many form widgets ('multiple-select', 'multiple-search-select', 'async-multiple-search-select') for this relation, or change front.detailMode to 'view'.`,
  );
}

/**
 * `dialog-string-list` and `inline-string-list` render `<au-string-list>`, a control for a
 * `string[]`, so they are valid ONLY on `type: array` with `arrayOptions.type: varchar`. Any other
 * declaration (a scalar, an enum array) would bind the control to a value it cannot edit, so it is a
 * generation error (fail fast, schema-first): it aborts BEFORE any file is written — translation
 * files included — naming the offending `<bc>/<module>.<property>`, the declared widget, the actual
 * type and the valid declaration. `generateFrontModule` calls this validator at step 0, beside
 * `validateGridMultiNotInDialog`.
 */
export function validateStringListWidgets(
  schema: import('../domain/model.js').ModuleDefinitionSchema,
): void {
  const stringListWidgets = new Set<string>([
    WidgetType.DIALOG_STRING_LIST,
    WidgetType.INLINE_STRING_LIST,
  ]);

  for (const property of schema.aggregateProperties ?? []) {
    const widgetType = property.widget?.type;
    if (!widgetType || !stringListWidgets.has(widgetType)) continue;

    const isVarcharArray =
      property.type === 'array' && property.arrayOptions?.type === 'varchar';
    if (isVarcharArray) continue;

    const actual =
      property.type === 'array' && property.arrayOptions?.type
        ? `type: 'array', arrayOptions.type: '${property.arrayOptions.type}'`
        : `type: '${property.type}'`;

    throw new Error(
      `[string-list ERROR] ${schema.boundedContextName}/${schema.moduleName}.${property.name} declares widget.type: '${widgetType}' but is ${actual}. This widget requires type: array with arrayOptions.type: varchar.`,
    );
  }
}

/**
 * static-graphql-documents (D4 prerequisite): `__module_name__.graphql.ts.eta`
 * derives `opCreate = <Bc>Create<ModPascal>` (create-one mutation) and
 * `opInsert = <Bc>Create<ModsPascal>` (create-many `insertMutation`) from
 * `moduleName`/`moduleNames` PascalCase. When both PascalCase forms are
 * IDENTICAL — an invariant/irregular plural, or a copy-paste mistake in the
 * YAML — the two mutations emit the SAME literal GraphQL operation name.
 * `typescript-operations` keeps a GLOBAL registry of operation names: two
 * operations sharing one name redefine/corrupt each other's generated
 * `<Op>Mutation`/`<Op>MutationVariables` types. This is a generation error
 * (fail fast, schema-first) — aborts BEFORE any file is written, naming the
 * offending `<bc>/<module>` and the remedy (declare a `moduleNames` whose
 * PascalCase differs from `moduleName`). Mirrors the `validateGridMultiNotInDialog`
 * fail-fast precedent above.
 *
 * harden-generator-emission-contract (section 3, follow-up #8): the check above
 * only ever caught the degenerate `moduleName`/`moduleNames` collapse. An
 * `additionalApi` derives its operation name independently
 * (`getClassNameAdditionalApi` — the SAME function the templates use to emit it,
 * not reimplemented here) and can ALSO collide, either with one of the module's
 * ten standard operations (`getStandardOperationNames`, shared with
 * `__module_name__.graphql.ts.eta` so the two can never derive different names
 * for the same schema) or with another `additionalApi` of the same YAML — both
 * corrupt `typescript-operations`' global name registry exactly like the
 * degenerate case above.
 *
 * Scope: this guard only ever sees ONE schema per `generate` run, so it does
 * NOT — and cannot — catch a collision across two DIFFERENT modules, nor
 * against a hand-written document outside the generator's reach. That class is
 * caught downstream, at build time, by the consumer's `graphql-codegen`
 * `documents` glob validation (`frontend-graphql-documents` capability,
 * "The consumer codegen config validates every document at build"). This
 * guard's job is only to make the generator's OWN output self-consistent
 * before it ever reaches that validation.
 */
export function validateOperationNameCollision(
  schema: import('../domain/model.js').ModuleDefinitionSchema,
): void {
  const modPascal = toPascalCase(schema.moduleName);
  const modsPascal = toPascalCase(schema.moduleNames);
  if (modPascal === modsPascal) {
    throw new Error(
      `[operation-name-collision ERROR] ${schema.boundedContextName}/${schema.moduleName}: moduleName ('${schema.moduleName}') and moduleNames ('${schema.moduleNames}') produce the SAME PascalCase ('${modPascal}'), so the create-one mutation (${toPascalCase(schema.boundedContextName)}Create${modPascal}) and the create-many mutation (${toPascalCase(schema.boundedContextName)}Create${modsPascal}) share one GraphQL operation name — typescript-operations corrupts the generated types for both. Declare a moduleNames that differs in PascalCase from moduleName (e.g. a proper plural) in the aggregate's *.aurora.yaml and regenerate.`,
    );
  }

  // Judgment Day round 1 (confirmed warning): six of the ten standard names
  // are emitted CONDITIONALLY — `graphql.ts.eta`'s own allowCreate/allowInsert/
  // allowUpdateById/allowUpdate/allowDeleteById/allowDelete gates mirror
  // `excludedOperations` exactly (opPaginate/opGet/opFindById/opFind are
  // gated by `ui` too, but this guard still always reserves their names).
  // An additionalApi deriving a name that only collides
  // with an EXCLUDED standard operation collides with nothing: that
  // operation is never emitted, so filter it out of the comparison set
  // instead of falsely flagging it.
  const standardOperations = getStandardOperationNames(schema);
  const EXCLUDABLE_STANDARD_OPERATIONS: Record<string, string> = {
    opCreate: 'create',
    opDelete: 'delete',
    opDeleteById: 'deleteById',
    opInsert: 'createBatch',
    opUpdate: 'update',
    opUpdateById: 'updateById',
  };
  // No layer on purpose: only a FULL exclusion drops the name, so this guard is
  // never narrower than what the run emits.
  const standardOperationNames = new Set(
    Object.entries(standardOperations)
      .filter(([key]) => {
        const excludedOperationName = EXCLUDABLE_STANDARD_OPERATIONS[key];
        return (
          excludedOperationName === undefined ||
          !isOperationExcluded(schema, excludedOperationName)
        );
      })
      .map(([, name]) => name),
  );
  const seenAdditionalApiPathByName = new Map<string, string>();

  // Judgment Day round 1 (confirmed warning): only additionalApis with a
  // `resolverType` of `query`/`mutation` reach the frontend at all —
  // validating the rest checks a surface the template never emits, and a
  // REST-only additionalApi's path is free to have its own shape (including
  // fewer than 3 segments). The third narrowing is `excludedLayers`: the
  // `'ui'` argument drops an entry whose frontend document is not emitted.
  //
  // Round 2 (finding 9): this used to reimplement the predicate inline while
  // claiming to use "the SAME filters `graphql.ts.eta` uses". It now CALLS
  // them, which is what task 3.2 did for the standard names — a second copy
  // of a rule is a second thing to keep in sync, and this one had already
  // drifted into a comment that was not true.
  const emittedAdditionalApis = [
    ...getAdditionalApiQueries(schema.additionalApis ?? [], 'ui'),
    ...getAdditionalApiMutations(schema.additionalApis ?? [], 'ui'),
  ];

  for (const additionalApi of emittedAdditionalApis) {
    let derivedName: string;
    try {
      derivedName = getClassNameAdditionalApi(additionalApi);
    } catch (error) {
      throw new Error(
        `[operation-name-collision ERROR] ${schema.boundedContextName}/${schema.moduleName}: additionalApi '${additionalApi.path}' (resolverType '${additionalApi.resolverType}') has an invalid path — ${(error as Error).message}. An additionalApi the frontend emits needs a path of at least 3 segments (boundedContext/.../action) to derive its GraphQL operation name. Fix the 'path' in the aggregate's *.aurora.yaml and regenerate.`,
      );
    }

    if (standardOperationNames.has(derivedName)) {
      throw new Error(
        `[operation-name-collision ERROR] ${schema.boundedContextName}/${schema.moduleName}: additionalApi '${additionalApi.path}' derives the operation name '${derivedName}', which collides with one of the module's ten standard operations. Rename the additionalApi's 'path' (bounded context / action / segments) so its derived PascalCase name differs, and regenerate.`,
      );
    }

    const collidingPath = seenAdditionalApiPathByName.get(derivedName);

    if (collidingPath !== undefined) {
      throw new Error(
        `[operation-name-collision ERROR] ${schema.boundedContextName}/${schema.moduleName}: additionalApi '${collidingPath}' and additionalApi '${additionalApi.path}' both derive the SAME operation name '${derivedName}'. Rename one of the two 'path' declarations so their derived PascalCase names differ, and regenerate.`,
      );
    }

    seenAdditionalApiPathByName.set(derivedName, additionalApi.path);
  }
}
