/**
 * FileManager — orchestrates template directory walking and delegates
 * filename resolution and file writing to dedicated modules.
 */

import chalk from 'chalk';
import fs from 'node:fs';
import path from 'node:path';

import type { DeclaredSurfaceObligation } from '../domain/declared-surface.ts';
import type { ExcludedOperationLayers } from '../domain/excluded-operations.ts';
import type {
  AdditionalApi,
  LockFile,
  Property,
  TemplateElement,
} from '../domain/model.ts';

import {
  AVOID_OVERWRITING_FILES,
  SKIP_DIRECTORIES,
} from '../domain/config.ts';
import { isAdditionalApiExcludedFromLayer } from '../domain/excluded-operations.ts';
import { isFilePathAllowed, layerOfPathSegments } from '../utils/path-allowed.ts';
import { writeFile } from './file-writer.ts';
import { replaceFilename } from './filename-resolver.ts';
import { getTemplatesDir, type TemplateData } from './template-engine.ts';

/**
 * Minimal logging surface used by the file manager and file writer.
 * Matches `oclif.Command.log` so commands can be passed directly.
 */
export interface FileLogger {
  log(message: string, ...args: unknown[]): void;
}

/**
 * Options for {@link generateFromTemplate} and {@link generateContents}.
 * Filtering and iteration-context fields are set internally when expanding template groups;
 * callers typically only set `force`, `lockFiles`, `templateData`, `verbose`, and the BC/module identifiers.
 */
export interface GenerateOptions {
  /** Bounded context name used for filename substitution (e.g. `__bounded_context_name__`). */
  boundedContextName?: string;
  /** Currently iterated additional API when expanding additional-@api templates. */
  currentAdditionalApi?: AdditionalApi;
  /** Currently iterated property when expanding per-property templates. */
  currentProperty?: Property;
  /** File path globs excluded from generation for this module. */
  excludedFiles?: string[];
  /** CRUD operations excluded for this module (e.g. `delete`, `update`). */
  excludedOperations?: ExcludedOperationLayers;
  /** If true, overwrite existing files respecting the lockfile integrity check. */
  force?: boolean;
  /** Existing lockfile entries consulted when a file already exists on disk. */
  lockFiles?: LockFile[];
  /** Module name used for filename substitution (`__module_name__`). */
  moduleName?: string;
  /** Plural form of the module name (`__module_names__`). */
  moduleNames?: string;
  /** Data passed into the Eta renderer as `it`. */
  templateData?: TemplateData;
  /** If false, skip Eta rendering and copy the template contents verbatim. */
  useTemplateEngine?: boolean;
  /** If true, log per-file detail under INFO/OVERWRITE tags. */
  verbose?: boolean;
}

/** Accumulated state of a generation run, mutated across recursive calls. */
export interface GenerationResult {
  /**
   * Declared-surface obligations reported this run (harden-generator-emission-contract,
   * section 9 / D11): an emitted file imports a `@api/graphql` type whose sole declaring
   * artifact — this module's own SDL — this run excluded via `excludedFiles`. The generator
   * cannot know what a hand-maintained replacement declares, so it does not abort; it keeps
   * emitting the import and the file, and reports the obligation instead.
   */
  declaredSurfaceObligations: DeclaredSurfaceObligation[];
  /**
   * Paths of files opted out via the `// ignored file` sentinel this run —
   * from `file-writer.ts`'s own template-render path AND from every
   * `CodeWriter` patcher (`getIgnoredFilePaths()`, harden-generator-
   * emission-contract, Judgment Day round 1 finding 1d). Reported next to
   * `patchedFiles` in the closing summary: an opt-out taking effect is a
   * significant, visible event, not a log line nobody reads.
   */
  ignoredFiles: string[];
  /** Lockfile entries captured during the run. Persisted by the caller. */
  lockFiles: LockFile[];
  /** Paths of `.origin.*` files written because the skeleton was user-modified. */
  originFiles: string[];
  /**
   * Paths of shared files effectively mutated in place by a `CodeWriter`
   * patcher this run (harden-generator-emission-contract, section 4 / D3).
   * Populated by the handlers after each `CodeWriter` finishes, from
   * `CodeWriter.getPatchedFilePaths()`. Always reported in the closing
   * summary — the visibility gap the `--force` incident of 2026-09-02
   * exposed (a resurrected route went unnoticed until the diff was read).
   */
  patchedFiles: string[];
}

function createGenerationResult(): GenerationResult {
  return {
    declaredSurfaceObligations: [],
    ignoredFiles: [],
    lockFiles: [],
    originFiles: [],
    patchedFiles: [],
  };
}

/**
 * Generate every file under a template element into the consumer project.
 * Main programmatic entry point of the generator engine.
 *
 * @param logger - Sink for `[FILE CREATED]`, `[FILE OVERWRITE]`, `[IGNORED FILE]` logs.
 * @param templateElement - Which template tree to expand (see {@link TemplateElement}).
 * @param relativeTargetBasePath - Output tree relative to `process.cwd()` (`backend`, `frontend`).
 * @param relativeTargetPath - Subdirectory under the base.
 * @param options - See {@link GenerateOptions}.
 * @param result - Accumulator. Pass across multiple calls to collect combined lockfile/origin lists.
 * @returns The (possibly pre-existing) `result`, for chaining.
 */
export async function generateFromTemplate(
  logger: FileLogger,
  templateElement: TemplateElement,
  relativeTargetBasePath: string,
  relativeTargetPath: string,
  options: GenerateOptions = {},
  result: GenerationResult = createGenerationResult(),
): Promise<GenerationResult> {
  const templatesDir = getTemplatesDir();
  const originPath = path.join(
    templatesDir,
    ...templateElement.split('/'),
  );

  await generateContents(
    logger,
    originPath,
    relativeTargetBasePath,
    relativeTargetPath,
    options,
    result,
  );

  return result;
}

/** True when the file belongs to a layer the additional API being rendered excludes. */
function isExcludedAdditionalApiLayer(targetFilePath: string, api: AdditionalApi | undefined): boolean {
  if (!api) return false;

  const layer = layerOfPathSegments(targetFilePath.split(path.sep));

  return layer !== undefined && isAdditionalApiExcludedFromLayer(api, layer);
}

/**
 * Recursively walk a template directory and generate every file into the target.
 * Applies filename substitution, exclusion filters, and overwrite rules from {@link GenerateOptions}.
 * Prefer {@link generateFromTemplate} unless you need a custom directory outside the bundled tree.
 */
export async function generateContents(
  logger: FileLogger,
  originPath: string,
  relativeTargetBasePath: string,
  relativeTargetPath: string,
  options: GenerateOptions = {},
  result: GenerationResult = createGenerationResult(),
): Promise<void> {
  const targetBasePath = process.cwd();

  if (!fs.existsSync(originPath)) return;

  const filesToCreate = fs.readdirSync(originPath);

  for (const file of filesToCreate) {
    const originFilePath = path.join(originPath, file);

    if (SKIP_DIRECTORIES.includes(file)) continue;

    const nameReplaced = replaceFilename(file, options);
    const stats = fs.statSync(originFilePath);

    if (stats.isFile()) {
      const templatesDir = getTemplatesDir();
      const templateRelative = path
        .join(
          originPath.replace(templatesDir + path.sep, ''),
          file.replace(/\.eta$/, ''),
        )
        .split(path.sep)
        .join('/');

      if (
        options.force &&
        fs.existsSync(
          path.join(relativeTargetBasePath, relativeTargetPath, nameReplaced),
        ) &&
        AVOID_OVERWRITING_FILES.includes(templateRelative)
      ) {
        continue;
      }

      const targetFilePath = path.join(
        relativeTargetBasePath,
        relativeTargetPath,
        nameReplaced,
      );

      if (
        !isFilePathAllowed(
          targetFilePath,
          options.excludedFiles ?? [],
          options.excludedOperations ?? {},
          options.boundedContextName ?? '',
          options.moduleName ?? '',
          options.moduleNames ?? '',
        ) ||
        isExcludedAdditionalApiLayer(targetFilePath, options.currentAdditionalApi)
      ) {
        if (options.verbose) {
          logger.log(
            '%s %s excluded',
            chalk.yellow.inverse.bold('[EXCLUDED]'),
            targetFilePath,
          );
        }

        continue;
      }

      // eslint-disable-next-line no-await-in-loop
      await writeFile(logger, originFilePath, file, options, {
        result,
        targetBasePath,
        targetRelativePath: path.join(relativeTargetBasePath, relativeTargetPath),
      });
    } else if (stats.isDirectory()) {
      const dirTargetPath = path.join(
        relativeTargetBasePath,
        relativeTargetPath,
        nameReplaced,
      );

      if (!isFilePathAllowed(
        dirTargetPath,
        options.excludedFiles ?? [],
        options.excludedOperations ?? {},
        options.boundedContextName ?? '',
        options.moduleName ?? '',
        options.moduleNames ?? '',
      )) {
        if (options.verbose) {
          logger.log(
            '%s %s excluded',
            chalk.yellow.inverse.bold('[EXCLUDED]'),
            dirTargetPath,
          );
        }

        continue;
      }

      const absoluteDir = path.join(targetBasePath, dirTargetPath);

      if (fs.existsSync(absoluteDir)) {
        if (options.verbose) {
          logger.log(
            '%s Directory %s exist',
            chalk.yellow.bold('[DIRECTORY EXIST]'),
            nameReplaced,
          );
        }
      } else {
        fs.mkdirSync(absoluteDir, { recursive: true });
        logger.log(
          '%s Directory %s created',
          chalk.greenBright.bold('[DIRECTORY CREATED]'),
          nameReplaced,
        );
      }

      // eslint-disable-next-line no-await-in-loop
      await generateContents(
        logger,
        path.join(originPath, file),
        relativeTargetBasePath,
        path.join(relativeTargetPath, nameReplaced),
        options,
        result,
      );
    }
  }
}
