/**
 * The steps `catalyst add` and `catalyst upgrade` run after a clean merge, because they live outside
 * the branch: the dependency install, the `.env` keys, the GraphQL types and the business-rules
 * index; then the banner of what the developer still has to do. A schema migration is never run.
 */
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { dirname, join } from 'node:path';

import type { PackageManifest } from '../domain/package-manifest.ts';

import {
  addedToolsSqlScripts,
  envValuesToWrite,
  missingRequiredEnvKeys,
} from '../domain/package-env.ts';
import { packagesWithChangedBackend } from '../domain/package-rendering-change.ts';
import { formatPendingPostMergeSteps, formatPostMergeBanner } from '../domain/post-merge-banner.ts';
import { regenerateBusinessRulesIndex } from './handler-utils.ts';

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
  /** Names of the packages whose `.env` keys this run writes (`add`: the added; `upgrade`: every locked one). */
  envPackages: string[];
  log?: (message: string) => void;
  /** The whole installed set after the merge. */
  manifests: PackageManifest[];
  projectDir: string;
  steps?: PostMergeSteps;
}

/** Without NODE_OPTIONS: options meant for this CLI process (a loader, a heap limit) must not reach the project's tools. */
function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.NODE_OPTIONS;
  return env;
}

function runPnpm(projectDir: string, args: string[]): void {
  execFileSync('pnpm', args, { cwd: projectDir, env: cleanEnv(), stdio: 'inherit' });
}

export const DEFAULT_POST_MERGE_STEPS: PostMergeSteps = {
  // The merge changes package.json on purpose, so the lockfile must follow it; under CI=true pnpm
  // defaults to --frozen-lockfile and would refuse.
  installDependencies: (projectDir) => runPnpm(projectDir, ['install', '--no-frozen-lockfile']),
  regenerateBusinessRulesIndex,
  regenerateGraphqlTypes: (projectDir) => runPnpm(projectDir, ['back:graphql:types']),
};

function git(projectDir: string, args: string[]): string {
  return execFileSync('git', args, { cwd: projectDir, encoding: 'utf8' }).trim();
}

export function currentHead(projectDir: string): string {
  return git(projectDir, ['rev-parse', 'HEAD']);
}

/** What changed from `beforeHead` to `toRef` (the merge result by default), without rename detection. */
export function readMergeChanges(
  projectDir: string,
  beforeHead: string,
  toRef = 'HEAD',
): MergeChanges {
  const list = (filter?: string): string[] =>
    git(projectDir, [
      'diff',
      '--name-only',
      '--no-renames',
      ...(filter ? [`--diff-filter=${filter}`] : []),
      beforeHead,
      toRef,
    ])
      .split('\n')
      .filter(Boolean);

  return { added: list('A'), changed: list() };
}

function readEnvContent(projectDir: string): string {
  const file = join(projectDir, 'backend', '.env');

  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

/** Appends the keys with a value that `backend/.env` lacks; an existing value is never touched. */
function writeMissingEnvKeys(projectDir: string, manifests: PackageManifest[]): void {
  const content = readEnvContent(projectDir);
  const toWrite = Object.entries(envValuesToWrite(manifests, content));

  if (toWrite.length === 0) return;

  const separator = content === '' || content.endsWith('\n') ? '' : '\n';
  const next = `${content}${separator}${toWrite.map(([key, value]) => `${key}=${value}\n`).join('')}`;
  const file = join(projectDir, 'backend', '.env');

  fs.mkdirSync(dirname(file), { recursive: true });
  fs.writeFileSync(file, next);
}

/** The commands the post-merge steps stand for, in order; a conflicted merge leaves all of them. */
const POST_MERGE_COMMANDS = ['pnpm install', 'pnpm back:graphql:types', 'pnpm br:generate'];

/**
 * Prints what is left to do by hand: `steps`, plus the `.env` keys of `envPackages` that
 * `backend/.env` still lacks (valued ones with their value, required ones to set). Reads the file,
 * writes nothing.
 */
export function logPendingPostMergeSteps(
  context: Pick<PostMergeContext, 'changes' | 'envPackages' | 'log' | 'manifests' | 'projectDir'>,
  leadIn: string,
  steps: string[] = POST_MERGE_COMMANDS,
): void {
  const log = context.log ?? (() => {});
  const envContent = readEnvContent(context.projectDir);
  const withKeys = context.manifests.filter((manifest) => context.envPackages.includes(manifest.name));

  log(
    formatPendingPostMergeSteps({
      changedPackages: packagesWithChangedBackend(context.manifests, context.changes.changed),
      leadIn,
      requiredEnvKeys: missingRequiredEnvKeys(withKeys, envContent),
      scripts: addedToolsSqlScripts(context.manifests, context.changes.added),
      steps,
      valuedEnvKeys: envValuesToWrite(withKeys, envContent),
    }),
  );
}

interface PostMergeStep {
  /** The command the developer runs by hand; absent for the `.env` write, which the key list covers. */
  command?: string;
  name: string;
  run: () => void;
}

/**
 * Runs the post-merge steps in order (install, `.env` keys, GraphQL types, rules index) and prints
 * the banner. Call it only after a merge without conflict. A step that throws stops the run: the
 * merge is already committed, so a rerun would be "up to date" and skip them; the failed and the
 * remaining steps and the pending `.env` keys are printed, and the error names them.
 */
export function runPostMergeSteps(context: PostMergeContext): void {
  const { changes, envPackages, manifests, projectDir } = context;
  const log = context.log ?? (() => {});
  const steps = context.steps ?? DEFAULT_POST_MERGE_STEPS;

  const pipeline: PostMergeStep[] = [
    {
      command: 'pnpm install',
      name: 'pnpm install',
      run: () => steps.installDependencies(projectDir),
    },
    {
      name: 'write the backend/.env keys',
      run: () =>
        writeMissingEnvKeys(
          projectDir,
          manifests.filter((manifest) => envPackages.includes(manifest.name)),
        ),
    },
    {
      command: 'pnpm back:graphql:types',
      name: 'pnpm back:graphql:types',
      run: () => steps.regenerateGraphqlTypes(projectDir),
    },
    {
      command: 'pnpm br:generate',
      name: 'pnpm br:generate',
      run: () => steps.regenerateBusinessRulesIndex(projectDir),
    },
  ];

  for (const [index, step] of pipeline.entries()) {
    try {
      step.run();
    } catch (error) {
      const pending = pipeline.slice(index);
      const reason = error instanceof Error ? error.message : String(error);
      const remaining = pending.slice(1).map((next) => next.name);

      logPendingPostMergeSteps(
        context,
        `Post-merge step "${step.name}" failed. Fix it, then run what is left:`,
        pending.flatMap((next) => (next.command ? [next.command] : [])),
      );

      throw new Error(
        `Post-merge step "${step.name}" failed: ${reason}.${remaining.length > 0 ? ` Not run: ${remaining.join(', ')}.` : ''}`,
        { cause: error },
      );
    }
  }

  const banner = formatPostMergeBanner({
    changedPackages: packagesWithChangedBackend(manifests, changes.changed),
    missingEnvKeys: missingRequiredEnvKeys(manifests, readEnvContent(projectDir)),
    scripts: addedToolsSqlScripts(manifests, changes.added),
  });

  if (banner !== '') log(banner);
}
