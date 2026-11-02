/**
 * The steps `catalyst add` and `catalyst upgrade` run after a clean merge, because they live outside
 * the branch: the dependency install, the `.env` keys, the GraphQL types and the business-rules
 * index; then the banner of what the developer still has to do. A schema migration is never run.
 */
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { dirname, join } from 'node:path';

import type { PackageManifest } from '../domain/package-manifest.js';

import {
  addedToolsSqlScripts,
  envValuesToWrite,
  missingRequiredEnvKeys,
} from '../domain/package-env.js';
import { packagesWithChangedBackend } from '../domain/package-rendering-change.js';
import { formatPostMergeBanner } from '../domain/post-merge-banner.js';
import { regenerateBusinessRulesIndex } from './handler-utils.js';

/** The side-effecting steps, injectable so a test spawns no install. */
export interface PostMergeSteps {
  installDependencies: (projectDir: string) => void;
  regenerateBusinessRulesIndex: (projectDir: string) => void;
  regenerateGraphqlTypes: (projectDir: string) => void;
}

/** Project-relative paths the merge touched: `added` is the subset it created. */
export interface MergeChanges {
  added: string[];
  changed: string[];
}

export interface PostMergeContext {
  changes: MergeChanges;
  log?: (message: string) => void;
  /** The whole installed set after the merge. */
  manifests: PackageManifest[];
  /** Names of the packages this run installed; only these may write `.env` keys. */
  newlyInstalled: string[];
  projectDir: string;
  steps?: PostMergeSteps;
}

/** Without NODE_OPTIONS: in dev mode it carries the ts-node loader, which breaks the project's tools. */
function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.NODE_OPTIONS;
  return env;
}

function runPnpm(projectDir: string, args: string[]): void {
  execFileSync('pnpm', args, { cwd: projectDir, env: cleanEnv(), stdio: 'inherit' });
}

export const DEFAULT_POST_MERGE_STEPS: PostMergeSteps = {
  installDependencies: (projectDir) => runPnpm(projectDir, ['install']),
  regenerateBusinessRulesIndex,
  regenerateGraphqlTypes: (projectDir) => runPnpm(projectDir, ['back:graphql:types']),
};

function git(projectDir: string, args: string[]): string {
  return execFileSync('git', args, { cwd: projectDir, encoding: 'utf8' }).trim();
}

export function currentHead(projectDir: string): string {
  return git(projectDir, ['rev-parse', 'HEAD']);
}

/** What the merge that moved HEAD from `beforeHead` touched, without rename detection. */
export function readMergeChanges(projectDir: string, beforeHead: string): MergeChanges {
  const list = (filter?: string): string[] =>
    git(projectDir, [
      'diff',
      '--name-only',
      '--no-renames',
      ...(filter ? [`--diff-filter=${filter}`] : []),
      beforeHead,
      'HEAD',
    ])
      .split('\n')
      .filter(Boolean);

  return { added: list('A'), changed: list() };
}

/** Appends the keys with a value that `backend/.env` lacks; an existing value is never touched. */
function writeMissingEnvKeys(projectDir: string, manifests: PackageManifest[]): string {
  const file = join(projectDir, 'backend', '.env');
  const content = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const toWrite = Object.entries(envValuesToWrite(manifests, content));

  if (toWrite.length === 0) return content;

  const separator = content === '' || content.endsWith('\n') ? '' : '\n';
  const next = `${content}${separator}${toWrite.map(([key, value]) => `${key}=${value}\n`).join('')}`;

  fs.mkdirSync(dirname(file), { recursive: true });
  fs.writeFileSync(file, next);
  return next;
}

/**
 * Runs the post-merge steps in order (install, `.env` keys, GraphQL types, rules index) and prints
 * the banner. Call it only after a merge without conflict.
 */
export function runPostMergeSteps(context: PostMergeContext): void {
  const { changes, manifests, newlyInstalled, projectDir } = context;
  const log = context.log ?? (() => {});
  const steps = context.steps ?? DEFAULT_POST_MERGE_STEPS;

  steps.installDependencies(projectDir);

  const envContent = writeMissingEnvKeys(
    projectDir,
    manifests.filter((manifest) => newlyInstalled.includes(manifest.name)),
  );

  steps.regenerateGraphqlTypes(projectDir);
  steps.regenerateBusinessRulesIndex(projectDir);

  const banner = formatPostMergeBanner({
    changedPackages: packagesWithChangedBackend(manifests, changes.changed),
    missingEnvKeys: missingRequiredEnvKeys(manifests, envContent),
    scripts: addedToolsSqlScripts(manifests, changes.added),
  });

  if (banner !== '') log(banner);
}
