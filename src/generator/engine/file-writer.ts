/**
 * File writer — handles writing a single template file with
 * overwrite/lock logic, binary copy, and .origin file creation.
 */

import chalk from 'chalk';
import fs from 'node:fs';
import path from 'node:path';

import type { LockFile } from '../domain/model.js';
import type { FileLogger, GenerateOptions, GenerationResult } from './file-manager.js';

import {
  ALLOWED_RENDER_EXTENSIONS,
  FILE_TAGS,
} from '../domain/config.js';
import { replaceFilename } from './filename-resolver.js';
import { findLockFile, sha1 } from './lock-file.js';
import { formatCode } from './prettier-engine.js';
import { render } from './template-engine.js';

// ─── Write Context ──────────────────────────────────────────────────

export interface WriteContext {
  result: GenerationResult;
  targetBasePath: string;
  targetRelativePath: string;
}

// ─── Public API ─────────────────────────────────────────────────────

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

  // Binary files: just copy
  if (!ALLOWED_RENDER_EXTENSIONS.includes(fileExtension)) {
    if (existFile && !options.force) {
      logger.log('%s %s exist', chalk.yellow.bold('[INFO]'), nameReplaced);
    } else {
      fs.copyFileSync(originFilePath, writePath, fs.constants.COPYFILE_FICLONE);
      logger.log('%s %s', chalk.green.bold('[FILE COPIED]'), nameReplaced);
    }

    return;
  }

  // Render template
  let contents = fs.readFileSync(originFilePath, 'utf8');

  if (options.useTemplateEngine !== false) {
    contents = render(originFilePath, {
      ...options.templateData,
      currentAdditionalApi: options.currentAdditionalApi,
      currentProperty: options.currentProperty,
      writePath,
    });
  }

  // Format with consumer project's Prettier before writing & hashing
  contents = await formatCode(contents, writePath);

  if (existFile && !options.force) {
    logger.log('%s %s exist', chalk.yellow.bold('[INFO]'), nameReplaced);
  } else if (existFile) {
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
    // New file
    const dir = path.dirname(writePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(writePath, contents, 'utf8');
    logger.log('%s %s', chalk.green.bold('[FILE CREATED]'), nameReplaced);
  }

  // Track in lock files
  const posixPath =
    path.sep === '\\' ? relativeFilePath.replaceAll('\\', '/') : relativeFilePath;

  ctx.result.lockFiles.push({
    integrity: `sha1:${sha1(contents)}`,
    path: posixPath,
  });
}

// ─── Internal ───────────────────────────────────────────────────────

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
  const currentFileHash = sha1(currentFile);
  const firstLine = currentFile.split(/\r?\n/)[0] ?? '';
  const firstLineHash = sha1(firstLine);

  // Check if file is marked as ignored
  const ignoredHashes = [
    FILE_TAGS.ignoredFile,
    FILE_TAGS.ignoredGraphQLFile,
    FILE_TAGS.ignoredHtmlFile,
  ];

  if (
    (ignoredHashes as string[]).includes(currentFileHash) ||
    (ignoredHashes as string[]).includes(firstLineHash)
  ) {
    logger.log(
      '%s %s',
      chalk.cyanBright.bold('[IGNORED FILE]'),
      params.nameReplaced,
    );
    return;
  }

  // Check lock file integrity
  const lockEntry = findLockFile(params.lockFiles, params.relativeFilePath);

  if (!lockEntry || lockEntry.integrity === `sha1:${currentFileHash}`) {
    // File unmodified or no lock entry → safe to overwrite
    fs.writeFileSync(params.writePath, params.contents, 'utf8');
    if (params.verbose) {
      logger.log(
        '%s %s',
        chalk.magenta.bold('[FILE OVERWRITE]'),
        params.nameReplaced,
      );
    }
  } else {
    // File was modified by user → create .origin file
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
}
