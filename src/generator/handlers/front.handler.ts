/**
 * Front-end handler — orchestrates code generation for the client side.
 *
 * Responsibilities:
 * 1. Template-based file generation (modules, translations, pivots)
 * 2. ts-morph reference wiring (interfaces, routes, navigation)
 * 3. Lock file management
 */

import * as fs from 'node:fs';
import { join } from 'node:path';

import type { GenerationContext } from '../domain/model.js';

import {
  APP_CONTAINER,
  DASHBOARD_CONTAINER,
  DASHBOARD_TRANSLATIONS,
  DETAIL_MODE,
} from '../domain/config.js';
import { buildPivotSchema } from '../domain/model.js';
import {
  getManyToManyRelationshipProperties,
  hasFormTabsProperties,
  hasI18nProperties,
} from '../domain/property-filters.js';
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
import { toKebabCase } from '../utils/string-utils.js';
import {
  buildOptions,
  copyDirRecursive,
  ensureDir,
  logger,
} from './handler-utils.js';

// ─── Public API ────────────────────────────────────────────────────

export async function generateFrontModule(
  ctx: GenerationContext,
): Promise<GenerationResult> {
  const { schema } = ctx;
  const result: GenerationResult = { lockFiles: [], originFiles: [] };

  // 1. Generate translation files
  await generateTranslationFiles(ctx, result);

  // 2. Generate front module files
  await generateModuleFiles(ctx, result);

  // 3. Generate module pivot files
  await generateModulePivotFiles(ctx, result);

  // 4. Wire ts-morph references
  await addReferences(ctx);

  // 5. Write lock file
  saveLockFiles(
    toKebabCase(schema.boundedContextName),
    schema.moduleName,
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

  copyDirRecursive(src, appName);
}

export async function addFrontPackage(
  packageFolder: string,
  _flags: GenerationContext['flags'],
): Promise<void> {
  if (!packageFolder) throw new Error('Package folder is required');

  const src = join(getBaseTemplatesDir(), 'frontend', 'packages', packageFolder);
  if (!fs.existsSync(src)) {
    throw new Error(`Front package folder "${packageFolder}" not found at ${src}`);
  }

  copyDirRecursive(src, '.');
}

// ─── Template Generation ────────────────────────────────────────────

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

async function generateModuleFiles(
  ctx: GenerationContext,
  result: GenerationResult,
): Promise<void> {
  const { schema } = ctx;
  const bcKebab = toKebabCase(schema.boundedContextName);
  const outputBase = join(ctx.baseDir, 'src', DASHBOARD_CONTAINER, bcKebab);
  ensureDir(ctx.baseDir, join('src', DASHBOARD_CONTAINER, bcKebab));

  const options = buildOptions(ctx.schema, ctx);

  // Skip the detail component file when the module opts into dialog mode.
  // `isFilePathAllowed` (in path-allowed.ts) matches via `endsWith`, so the
  // bare filename is enough; the emission planner does not need to know the
  // full target path.
  if (schema.front?.detailMode === DETAIL_MODE.DIALOG) {
    const modKebab = toKebabCase(schema.moduleName);
    options.excludedFiles = [
      ...(options.excludedFiles ?? []),
      `${modKebab}-detail.component.ts`,
    ];

    // SPEC-12: dialog mode + widget.tab declared = warn and ignore tabs.
    // The form template detects `detailMode === 'dialog'` and renders fields
    // without the <hlm-tabs> wrapper; the warning surfaces the PRD violation.
    if (hasFormTabsProperties(schema.aggregateProperties)) {
      console.warn(
        `[SPEC-12 warning] tabs declared on module ${schema.moduleName} with detailMode: dialog — tabs are ignored in dialog mode (space too limited). Render proceeds without tabs.`,
      );
    }
  }

  await generateFromTemplate(
    logger,
    'frontend/module',
    outputBase,
    '',
    options,
    result,
  );
}

async function generateModulePivotFiles(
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
      DASHBOARD_CONTAINER,
      pivotBcKebab,
    );
    ensureDir(ctx.baseDir, join('src', DASHBOARD_CONTAINER, pivotBcKebab));

    const pivotOptions = buildOptions(buildPivotSchema(pivot), ctx);

    // eslint-disable-next-line no-await-in-loop
    await generateFromTemplate(
      logger,
      'frontend/module',
      pivotOutputBase,
      '',
      pivotOptions,
      result,
    );
  }
}

// ─── ts-morph Reference Wiring (fully implemented) ─────────────────

async function addReferences(ctx: GenerationContext): Promise<void> {
  const { schema } = ctx;
  const srcDir = join(ctx.baseDir, 'src');

  const codeWriter = new CodeWriter({
    aggregateName: schema.aggregateName,
    apiDirectory: APP_CONTAINER.replace('@', ''),
    appDirectory: join(APP_CONTAINER),
    boundedContextName: schema.boundedContextName.toLowerCase(),
    hasI18n: hasI18nProperties(schema.aggregateProperties),
    moduleName: schema.moduleName.toLowerCase(),
    moduleNames: schema.moduleNames.toLowerCase(),
    srcDirectory: srcDir,
  });

  const safeRun = (label: string, fn: () => void): void => {
    try {
      fn();
    } catch (error) {
      logger.log(`[code-writer] ${label} skipped: ${(error as Error).message}`);
    }
  };

  safeRun('generateFrontRoutes', () => codeWriter.generateFrontRoutes());
  safeRun('declareFrontBoundedContext', () => codeWriter.declareFrontBoundedContext());
  safeRun('generateFrontNavigation', () =>
    codeWriter.generateFrontNavigation(
      srcDir,
      schema.boundedContextName,
      schema.moduleName,
      schema.moduleNames,
      schema.front?.outlineIcon,
    ),
  );
  safeRun('registerFrontNavigation', () => codeWriter.registerFrontNavigation());
  safeRun('generateFrontTranslations(en)', () => codeWriter.generateFrontTranslations(schema.aggregateProperties, 'en'));
  safeRun('generateFrontTranslations(es)', () => codeWriter.generateFrontTranslations(schema.aggregateProperties, 'es'));
  safeRun('generateFrontNavigationTranslation(en)', () => codeWriter.generateFrontNavigationTranslation('en'));
  safeRun('generateFrontNavigationTranslation(es)', () => codeWriter.generateFrontNavigationTranslation('es'));

  await codeWriter.formatSavedFiles();
}

