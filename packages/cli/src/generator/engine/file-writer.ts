/**
 * File writer — handles writing a single template file with
 * overwrite/lock logic, binary copy, and .origin file creation.
 *
 * When a file's sha1(currentContent) matches the lockfile integrity, it is
 * overwritten in place. When it diverges (user modified), a .origin file is
 * created with the new template content for manual review.
 */

import chalk from 'chalk';
import fs from 'node:fs';
import path from 'node:path';

import type { DeclaredSurfaceObligation } from '../domain/declared-surface.js';
import type { LockFile, Property } from '../domain/model.js';
import type { FileLogger, GenerateOptions, GenerationResult } from './file-manager.js';

import { ALLOWED_RENDER_EXTENSIONS } from '../domain/config.js';
import { findDeclaredSurfaceObligations } from '../domain/declared-surface.js';
import { getEnumProperties } from '../domain/property-filters.js';
import { replaceFilename } from './filename-resolver.js';
import { isFileContentIgnored } from './ignored-file.js';
import {
  findLockFile,
  sha1,
} from './lock-file.js';
import { formatCode } from './prettier-engine.js';
import { render } from './template-engine.js';

export interface WriteContext {
  result: GenerationResult;
  targetBasePath: string;
  targetRelativePath: string;
}

export async function writeFile(
  logger: FileLogger,
  originFilePath: string,
  file: string,
  options: GenerateOptions,
  ctx: WriteContext,
): Promise<void> {
  const nameReplaced = replaceFilename(file, options);
  const relativeFilePath = path.join(ctx.targetRelativePath, nameReplaced);
  const writePath = path.join(ctx.targetBasePath, relativeFilePath);
  const existFile = fs.existsSync(writePath);
  const fileExtension = path.extname(originFilePath.replace(/\.eta$/, ''));

  // Binary file → straight copy
  if (!ALLOWED_RENDER_EXTENSIONS.includes(fileExtension)) {
    if (existFile && !options.force) {
      logger.log('%s %s exist', chalk.yellow.bold('[INFO]'), nameReplaced);
    } else {
      fs.copyFileSync(originFilePath, writePath, fs.constants.COPYFILE_FICLONE);
      logger.log('%s %s', chalk.green.bold('[FILE COPIED]'), nameReplaced);
    }

    return;
  }

  let contents = fs.readFileSync(originFilePath, 'utf8');

  if (options.useTemplateEngine !== false) {
    contents = render(originFilePath, {
      ...options.templateData,
      currentAdditionalApi: options.currentAdditionalApi,
      currentProperty: options.currentProperty,
      writePath,
    });
  }

  // IMPORTANT: format with the consumer project's Prettier BEFORE writing & hashing.
  contents = await formatCode(contents, writePath);

  if (existFile && !options.force) {
    logger.log('%s %s exist', chalk.yellow.bold('[INFO]'), nameReplaced);
  } else if (existFile) {
    reportDeclaredSurfaceObligations({ contents, importingFile: relativeFilePath, logger, options, result: ctx.result });
    handleExistingFile(logger, {
      contents,
      lockFiles: options.lockFiles ?? [],
      nameReplaced,
      relativeFilePath,
      result: ctx.result,
      targetRelativePath: ctx.targetRelativePath,
      verbose: options.verbose,
      writePath,
    });
  } else {
    // New file — template body is canonical
    reportDeclaredSurfaceObligations({ contents, importingFile: relativeFilePath, logger, options, result: ctx.result });
    const dir = path.dirname(writePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(writePath, contents, 'utf8');
    logger.log('%s %s', chalk.green.bold('[FILE CREATED]'), nameReplaced);
  }

  // Track in lock files — integrity reflects the TEMPLATE output (`contents`),
  // NOT any merged or modified on-disk content. This is critical: the next
  // regeneration compares disk against this hash to detect user edits.
  const posixPath =
    path.sep === '\\' ? relativeFilePath.replaceAll('\\', '/') : relativeFilePath;

  const lockEntry: LockFile = {
    integrity: `sha1:${sha1(contents)}`,
    path: posixPath,
  };

  ctx.result.lockFiles.push(lockEntry);
}

interface ExistingFileParams {
  contents: string;
  lockFiles: LockFile[];
  nameReplaced: string;
  relativeFilePath: string;
  result: GenerationResult;
  targetRelativePath: string;
  verbose?: boolean;
  writePath: string;
}

function handleExistingFile(
  logger: FileLogger,
  params: ExistingFileParams,
): void {
  const currentFile = fs.readFileSync(params.writePath, 'utf8');

  // Ignored files skip the entire pipeline (no merge, no .origin).
  if (isFileContentIgnored(currentFile)) {
    params.result.ignoredFiles.push(params.writePath);
    logger.log(
      '%s %s',
      chalk.cyanBright.bold('[IGNORED FILE]'),
      params.nameReplaced,
    );
    return;
  }

  const lockEntry = findLockFile(params.lockFiles, params.relativeFilePath);
  const fileUnchanged =
    !lockEntry || lockEntry.integrity === `sha1:${sha1(currentFile)}`;

  if (fileUnchanged) {
    fs.writeFileSync(params.writePath, params.contents, 'utf8');
    if (params.verbose) {
      logger.log(
        '%s %s',
        chalk.magenta.bold('[FILE OVERWRITE]'),
        params.nameReplaced,
      );
    }

    return;
  }

  // File was modified by user → create .origin with new template content so
  // the user can review and apply the diff manually.
  const originPath = params.writePath.replace(/\.(?=[^.]*$)/, '.origin.');
  fs.writeFileSync(originPath, params.contents, 'utf8');

  const originFileName = params.nameReplaced.replace(/\.(?=[^.]*$)/, '.origin.');
  params.result.originFiles.push(
    path.join(params.targetRelativePath, originFileName),
  );

  logger.log(
    '%s %s',
    chalk.redBright.bold('[ORIGIN FILE CREATED]'),
    originFileName,
  );
}

interface DeclaredSurfaceReportParams {
  contents: string;
  importingFile: string;
  logger: FileLogger;
  options: GenerateOptions;
  result: GenerationResult;
}

/**
 * Defect E (harden-generator-emission-contract, section 9 / D11): records and
 * logs any declared-surface obligation this file's rendered content carries.
 * The count feeds the run's closing summary (always visible, mirroring
 * `[FILE PATCHED]`'s convention); per-occurrence detail is gated by
 * `--verbose`.
 */
function reportDeclaredSurfaceObligations(params: DeclaredSurfaceReportParams): void {
  const { contents, importingFile, logger, options, result } = params;

  // The aggregate's own enum properties resolved through the SAME filter the
  // SDL template iterates (`getEnumProperties`) — never a reimplementation
  // (Judgment Day round 2, finding 9). `templateData.schema` is the schema of
  // whatever is being emitted right now, so a pivot's own enum properties
  // resolve for the pivot.
  const renderedSchema = options.templateData?.schema as
    | undefined
    | { aggregateProperties?: Property[] };
  const enumPropertyNames = getEnumProperties(
    renderedSchema?.aggregateProperties ?? [],
  ).map((property) => property.name);

  const obligations: DeclaredSurfaceObligation[] = findDeclaredSurfaceObligations({
    boundedContextName: options.boundedContextName ?? '',
    contents,
    enumPropertyNames,
    excludedFiles: options.excludedFiles ?? [],
    importingFile,
    moduleName: options.moduleName ?? '',
    moduleNames: options.moduleNames ?? '',
  });

  for (const obligation of obligations) {
    result.declaredSurfaceObligations.push(obligation);
    if (options.verbose) {
      // SPEC CONFORMITY finding F5: the requirement says the report names the
      // `<bc>/<module>`. It was only implicit in the artifact path; the object
      // carried it all along, so print it.
      logger.log(
        '%s %s/%s: %s imports %s from the excluded %s',
        chalk.yellow.bold('[DECLARED SURFACE OBLIGATION]'),
        obligation.boundedContextName,
        obligation.moduleName,
        obligation.importingFile,
        obligation.importedType,
        obligation.excludedArtifact,
      );
    }
  }
}
