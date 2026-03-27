/**
 * FileManager — orchestrates template directory walking and delegates
 * filename resolution and file writing to dedicated modules.
 */

import chalk from 'chalk';
import fs from 'node:fs';
import path from 'node:path';

import type {
  AdditionalApi,
  LockFile,
  Property,
  TemplateElement,
} from '../domain/model.js';

import {
  AVOID_OVERWRITING_FILES,
  SKIP_DIRECTORIES,
} from '../domain/config.js';
import { isFilePathAllowed } from '../utils/path-allowed.js';
import { writeFile } from './file-writer.js';
import { replaceFilename } from './filename-resolver.js';
import { getTemplatesDir, type TemplateData } from './template-engine.js';

// ─── Logging Interface ──────────────────────────────────────────────

export interface FileLogger {
  log(message: string, ...args: unknown[]): void;
}

// ─── Options ────────────────────────────────────────────────────────

export interface GenerateOptions {
  boundedContextName?: string;
  currentAdditionalApi?: AdditionalApi;
  currentProperty?: Property;
  excludedFiles?: string[];
  excludedOperations?: string[];
  force?: boolean;
  lockFiles?: LockFile[];
  moduleName?: string;
  moduleNames?: string;
  templateData?: TemplateData;
  useTemplateEngine?: boolean;
  verbose?: boolean;
}

// ─── Accumulated State ──────────────────────────────────────────────

export interface GenerationResult {
  lockFiles: LockFile[];
  originFiles: string[];
}

function createGenerationResult(): GenerationResult {
  return { lockFiles: [], originFiles: [] };
}

// ─── Public API ─────────────────────────────────────────────────────

/**
 * Generate all files from a template element.
 * This is the main entry point — equivalent to TemplateGenerator.generateStaticContents().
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

/**
 * Recursively walk a template directory and generate output files.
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
      // Check avoid-overwrite list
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

      // Check exclusions
      const targetFilePath = path.join(
        relativeTargetBasePath,
        relativeTargetPath,
        nameReplaced,
      );

      if (!isFilePathAllowed(
        targetFilePath,
        options.excludedFiles ?? [],
        options.excludedOperations ?? [],
        options.boundedContextName ?? '',
        options.moduleName ?? '',
        options.moduleNames ?? '',
      )) {
        logger.log(
          '%s %s excluded',
          chalk.yellow.inverse.bold('[EXCLUDED]'),
          targetFilePath,
        );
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
        options.excludedOperations ?? [],
        options.boundedContextName ?? '',
        options.moduleName ?? '',
        options.moduleNames ?? '',
      )) {
        logger.log(
          '%s %s excluded',
          chalk.yellow.inverse.bold('[EXCLUDED]'),
          dirTargetPath,
        );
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
