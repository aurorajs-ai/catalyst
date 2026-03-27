/**
 * ReviewOverwrites — interactive review flow for .origin files after generation.
 *
 * When --force generates .origin files (user-modified files with hash mismatch),
 * this module offers a VS Code diff + action loop to manage each conflict.
 *
 * Non-interactive mode (no TTY or --no-review) logs a warning and exits,
 * leaving .origin files in place for manual review.
 */

import confirm from '@inquirer/confirm';
import select from '@inquirer/select';
import chalk from 'chalk';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import type { FileLogger } from './file-manager.js';

// ─── Public API ─────────────────────────────────────────────────────

export interface ReviewOverwritesOptions {
  interactive: boolean;
  logger: FileLogger;
  originFiles: string[];
}

export async function reviewOverwrites(
  options: ReviewOverwritesOptions,
): Promise<void> {
  const { interactive, logger, originFiles } = options;

  if (originFiles.length === 0) return;

  // WARNING banner
  logger.log('');
  logger.log(chalk.yellow.bold('********************************************'));
  logger.log(chalk.yellow.bold('***              ATTENTION!              ***'));
  logger.log(chalk.yellow.bold('********************************************'));
  logger.log(
    chalk.yellow(
      '⚠ WARNING 🔺 There are files that have not been overwritten because they were modified, the following origin files have been created.',
    ),
  );

  for (const file of originFiles) {
    logger.log(chalk.yellow(`❓ ${file}`));
  }

  if (!interactive) {
    logger.log(chalk.cyan('.origin files left in place for manual review.'));
    return;
  }

  // Interactive flow
  const shouldManage = await confirm({
    default: true,
    message: 'Do you want to manage origin files?',
  });

  if (!shouldManage) {
    deleteOriginFiles(logger, originFiles);
    return;
  }

  await manageOriginFiles(logger, [...originFiles]);
}

// ─── Internal ───────────────────────────────────────────────────────

async function manageOriginFiles(
  logger: FileLogger,
  remainingFiles: string[],
): Promise<void> {
  let nextFile: string | undefined;

  while (remainingFiles.length > 0) {
    const selectedFile =
      nextFile ??
      // eslint-disable-next-line no-await-in-loop
      (await selectFile(remainingFiles));
    nextFile = undefined;

    if (!selectedFile) break;

    openDiff(selectedFile);

    // eslint-disable-next-line no-await-in-loop
    const action = await selectAction();

    switch (action) {
      case 'delete': {
        deleteOriginFile(logger, selectedFile);
        removeFromArray(remainingFiles, selectedFile);
        nextFile = remainingFiles[0];
        break;
      }

      case 'finish': {
        deleteOriginFiles(logger, remainingFiles);
        return;
      }

      case 'go-back': {
        break;
      }

      case 'ignore': {
        ignoreFile(logger, selectedFile);
        removeFromArray(remainingFiles, selectedFile);
        nextFile = remainingFiles[0];
        break;
      }

      case 'replace': {
        replaceWithOrigin(logger, selectedFile);
        removeFromArray(remainingFiles, selectedFile);
        nextFile = remainingFiles[0];
        break;
      }
    }
  }
}

function removeFromArray(arr: string[], item: string): void {
  const idx = arr.indexOf(item);
  if (idx !== -1) arr.splice(idx, 1);
}

async function selectFile(files: string[]): Promise<string | undefined> {
  if (files.length === 0) return undefined;

  return select<string>({
    choices: files.map((file) => ({
      name: file,
      value: file,
    })),
    message: 'Select file to manage:',
  });
}

type ReviewAction = 'delete' | 'finish' | 'go-back' | 'ignore' | 'replace';

async function selectAction(): Promise<ReviewAction> {
  return select<ReviewAction>({
    choices: [
      { name: 'Delete origin file and load next', value: 'delete' },
      {
        name: 'Ignore the file to be overwritten in future revisions',
        value: 'ignore',
      },
      { name: 'Replace current file with origin file', value: 'replace' },
      { name: 'Go to file selection', value: 'go-back' },
      { name: 'Finish comparison and exit', value: 'finish' },
    ],
    message: 'Select an action:',
  });
}

function openDiff(originFile: string): void {
  const currentFile = originFileToCurrentFile(originFile);
  const absOrigin = path.resolve(originFile);
  const absCurrent = path.resolve(currentFile);

  try {
    execFileSync('code', ['--diff', absOrigin, absCurrent], {
      stdio: 'ignore',
    });
  } catch {
    // VS Code not in PATH — silently continue
  }
}

function deleteOriginFile(logger: FileLogger, originFile: string): void {
  const absPath = path.resolve(originFile);
  if (fs.existsSync(absPath)) {
    fs.unlinkSync(absPath);
    logger.log('%s %s', chalk.red.bold('[DELETED]'), originFile);
  }
}

function deleteOriginFiles(logger: FileLogger, files: string[]): void {
  for (const file of files) {
    deleteOriginFile(logger, file);
  }
}

function ignoreFile(logger: FileLogger, originFile: string): void {
  const currentFile = originFileToCurrentFile(originFile);
  const absPath = path.resolve(currentFile);

  // Prepend the appropriate ignore tag based on file extension
  if (fs.existsSync(absPath)) {
    const tag = getIgnoreTag(currentFile);
    const content = fs.readFileSync(absPath, 'utf8');
    fs.writeFileSync(absPath, `${tag}\n${content}`, 'utf8');
  }

  deleteOriginFile(logger, originFile);
  logger.log(
    '%s %s will be ignored in future overwrites',
    chalk.cyan.bold('[IGNORED]'),
    currentFile,
  );
}

function getIgnoreTag(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.graphql':
      return '# ignored file';
    case '.htm':
    case '.html':
      return '<!-- ignored file -->';
    default:
      return '// ignored file';
  }
}

function replaceWithOrigin(logger: FileLogger, originFile: string): void {
  const currentFile = originFileToCurrentFile(originFile);
  const absOrigin = path.resolve(originFile);
  const absCurrent = path.resolve(currentFile);

  if (fs.existsSync(absOrigin)) {
    fs.copyFileSync(absOrigin, absCurrent);
    fs.unlinkSync(absOrigin);
    logger.log(
      '%s %s replaced with origin version',
      chalk.green.bold('[REPLACED]'),
      currentFile,
    );
  }
}

function originFileToCurrentFile(originFile: string): string {
  return originFile.replace('.origin.', '.');
}
