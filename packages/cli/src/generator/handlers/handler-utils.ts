/** Shared utilities for back and front handlers. */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import path, { join } from 'node:path';

import type {
  GenerationContext,
  ModuleDefinitionSchema,
  Property,
} from '../domain/model.js';
import type { FileLogger, GenerateOptions } from '../engine/file-manager.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../domain/config.js';
import { excludedLayersOf } from '../domain/excluded-operations.js';
import { hasI18nProperties } from '../domain/property-filters.js';
import { WidgetType } from '../domain/widget-type.js';

export const logger: FileLogger = console;

const SKIP_COPY = new Set(['coverage', 'dist', 'node_modules']);

/**
 * `npm pack` drops `.gitignore` and `.npmrc` from a tarball whatever `files` says, so the template
 * mirror stores them undotted and the copy restores the dot. Mirrors
 * `scripts/packager/lib/scaffold-dotfiles.mjs`.
 */
const SCAFFOLD_DOTFILES = new Map([
  ['gitignore', '.gitignore'],
  ['npmrc', '.npmrc'],
]);

/**
 * Recursively copies `src` into `dest`.
 *
 * @param src   - Source directory.
 * @param dest  - Destination directory (created if absent).
 * @param force - When `false` (default) a file that already exists in `dest`
 *                is SKIPPED (preserved); the destination path is collected and
 *                returned so the caller can report it to the user.
 *                When `true` every file is overwritten unconditionally
 *                (previous behaviour, used by application-scaffold copies).
 * @returns Array of absolute destination paths that were skipped.
 */
export function copyDirRecursive(
  src: string,
  dest: string,
  force = false,
): string[] {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });

  const skipped: string[] = [];

  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (SKIP_COPY.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(
      dest,
      SCAFFOLD_DOTFILES.get(entry.name) ?? entry.name,
    );

    if (entry.isDirectory()) {
      const childSkipped = copyDirRecursive(srcPath, destPath, force);
      skipped.push(...childSkipped);
    } else if (!force && fs.existsSync(destPath)) {
      skipped.push(destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }

  return skipped;
}

/**
 * Merge the navigation i18n fragment of a frontend package (`<fragmentDir>/{lang}.json`) into the
 * consumer's `<frontendDir>/public/i18n/navigation/{lang}.json`.
 *
 * Add-if-missing: an existing value is the developer's translation and is never overwritten, not
 * even with `--force`. New keys are appended after the existing ones. A dictionary the consumer
 * does not have is not created, and an unchanged merge writes nothing.
 */
export function mergeNavigationI18n(fragmentDir: string, frontendDir: string): void {
  for (const lang of ['en', 'es']) {
    const fragmentPath = join(fragmentDir, `${lang}.json`);
    const dictionaryPath = join(frontendDir, 'public', 'i18n', 'navigation', `${lang}.json`);
    if (!fs.existsSync(fragmentPath) || !fs.existsSync(dictionaryPath)) continue;

    const fragment = JSON.parse(fs.readFileSync(fragmentPath, 'utf8')) as Record<string, string>;
    const dictionary = JSON.parse(fs.readFileSync(dictionaryPath, 'utf8')) as Record<
      string,
      string
    >;
    const missing = Object.entries(fragment).filter(([key]) => !(key in dictionary));
    if (missing.length === 0) continue;

    fs.writeFileSync(
      dictionaryPath,
      `${JSON.stringify({ ...dictionary, ...Object.fromEntries(missing) }, null, 2)}\n`,
    );
  }
}

/**
 * Regenerates the project's business-rules index (`cliter/business-rules-index.json` and
 * `docs/business-rules/INDEX.md`) from the rule files on disk. The script lives at the monorepo
 * root, unlike every other handler step, which works inside `backend/` or `frontend/`: this is the
 * one place that decides its working directory.
 */
export function regenerateBusinessRulesIndex(monorepoRoot: string): void {
  // Without NODE_OPTIONS: in dev mode it carries the ts-node loader, which breaks the project's tsx.
  const env = { ...process.env };
  delete env.NODE_OPTIONS;

  // Only errors reach the terminal: the script's progress output would interleave with the spinner.
  execFileSync('pnpm', ['br:generate'], {
    cwd: monorepoRoot,
    env,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}

export function ensureDir(baseDir: string, relativePath: string): void {
  const absolute = join(process.cwd(), baseDir, relativePath);
  if (!fs.existsSync(absolute)) {
    fs.mkdirSync(absolute, { recursive: true });
  }
}

export function buildOptions(
  schema: ModuleDefinitionSchema,
  ctx: GenerationContext,
): GenerateOptions {
  return {
    boundedContextName: schema.boundedContextName,
    excludedFiles: schema.excludedFiles,
    excludedOperations: excludedLayersOf(schema),
    force: ctx.flags.force,
    lockFiles: ctx.lockFiles,
    moduleName: schema.moduleName,
    moduleNames: schema.moduleNames,
    templateData: {
      gender: GENDER,
      // Pre-resolved key into the global i18n gendered entries (`{ F: "Nueva", M: "Nuevo" }`).
      // Templates concatenate as `t('New.<%= it.genderKey %>')`. Falls back to `'M'` when the
      // schema has no `front` (e.g. pivots).
      genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
      i18nStrategy: schema.i18nStrategy ?? 'embedded',
      isI18n: hasI18nProperties(schema.aggregateProperties),
      propertyType: PROPERTY_TYPE,
      relationshipType: RELATIONSHIP_TYPE,
      schema,
      widgetType: WidgetType,
    },
    verbose: ctx.flags.verbose,
  };
}

export function buildPropertyOptions(
  baseOptions: GenerateOptions,
  property: Property,
): GenerateOptions {
  return {
    ...baseOptions,
    currentProperty: property,
    templateData: {
      ...baseOptions.templateData,
      moduleNamePrefix: '',
      moduleNameSuffix: property.isI18n ? 'I18n' : '',
    },
  };
}
