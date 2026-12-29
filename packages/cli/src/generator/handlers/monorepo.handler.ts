import { execFileSync, execSync } from 'node:child_process';
import * as fs from 'node:fs';
import { basename, join } from 'node:path';

import { SCAFFOLD_BRANCH } from '../domain/config.ts';
import { writeProjectLockfile } from '../domain/project-lockfile-io.ts';
import type { LockfileChoices, MobileApplication } from '../domain/project-lockfile.ts';
import { getBaseTemplatesDir } from '../engine/template-engine.ts';
import { copyDirRecursive, regenerateBusinessRulesIndex } from './handler-utils.ts';
import { copyMobileTemplate } from './mobile-scaffold.ts';
import { writeOAuthKeyPair } from './oauth-key-pair.ts';

const BACKLOG_CONFIG_FILE = join('.backlog', 'config.yml');
const PROJECT_NAME_LINE = /^project_name:.*$/m;
const DATA_VERSION_LINE = /^backlog_data_version:.*\n?/m;

/**
 * Names the Backlog.md board after the project: `backlog board` titles its terminal
 * `<project_name> - Board`, so a board left with the template's name is indistinguishable from
 * every other project's. A scaffold without a board config has nothing to name.
 */
function nameBacklogBoard(dest: string, projectName: string): void {
  const file = join(dest, BACKLOG_CONFIG_FILE);
  if (!fs.existsSync(file)) return;

  const content = fs.readFileSync(file, 'utf8');
  if (!PROJECT_NAME_LINE.test(content)) {
    throw new Error(`${BACKLOG_CONFIG_FILE} of the scaffold has no project_name line to name the board after the project.`);
  }

  // A JSON string is a valid double-quoted YAML scalar, whatever the name holds.
  fs.writeFileSync(file, content.replace(PROJECT_NAME_LINE, `project_name: ${JSON.stringify(projectName)}`));
}

/**
 * Takes the data version out of a rendering. It tells Backlog.md that the board needs no conversion,
 * which is true for a new project only: `catalyst upgrade` would deliver it to a project whose data
 * is older, and Backlog.md would then leave that data unconverted, with no message.
 */
function removeBoardDataVersion(dest: string): void {
  const file = join(dest, BACKLOG_CONFIG_FILE);
  if (!fs.existsSync(file)) return;

  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(DATA_VERSION_LINE, ''));
}

/**
 * Gives a new project the data version of the template, in a commit on `main`: outside the scaffold
 * branch, and committed because `catalyst add` and `catalyst upgrade` refuse modified tracked files.
 */
export function commitBoardDataVersion(templatesDir: string, projectDir: string): void {
  const template = join(templatesDir, 'monorepo', BACKLOG_CONFIG_FILE);
  const line = fs.existsSync(template) ? DATA_VERSION_LINE.exec(fs.readFileSync(template, 'utf8'))?.[0] : undefined;
  if (line === undefined) return;

  fs.appendFileSync(join(projectDir, BACKLOG_CONFIG_FILE), `${line.trimEnd()}\n`);
  execFileSync('git', ['commit', '-q', '-m', 'chore(backlog): record the board data version', '--', BACKLOG_CONFIG_FILE], {
    cwd: projectDir,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}

/**
 * Renders the scaffold (monorepo root, `backend/` and `frontend/` applications) into `dest`, plus
 * the mobile application when `choices.mobile` is set (the template copied over the base one, with
 * the identity of the project) and records the choice in the lockfile. Shared by `catalyst new` and
 * `catalyst upgrade`. It runs only the copy: the install, the `.env` copy and the GraphQL codegen
 * stay out, so their output never belongs to a rendering.
 * `projectName` is the name of the project folder; every rendering of one project must receive the
 * same one, or `catalyst upgrade` would rename what `catalyst new` named. The pipeline set is not
 * rendered here: `renderProject` copies it and records it in the lockfile it rewrites.
 */
export function renderScaffold(
  templatesDir: string,
  dest: string,
  cliVersion: string,
  projectName: string,
  choices: LockfileChoices = {},
): void {
  const monorepoSrc = join(templatesDir, 'monorepo');
  if (!fs.existsSync(monorepoSrc)) {
    throw new Error(`Monorepo template not found at ${monorepoSrc}`);
  }

  copyDirRecursive(monorepoSrc, dest);
  nameBacklogBoard(dest, projectName);
  removeBoardDataVersion(dest);

  const backAppSrc = join(templatesDir, 'backend', 'application');
  if (!fs.existsSync(backAppSrc)) {
    throw new Error(`Backend application template not found at ${backAppSrc}`);
  }

  copyDirRecursive(backAppSrc, join(dest, 'backend'));

  const frontAppSrc = join(templatesDir, 'frontend', 'application');
  if (!fs.existsSync(frontAppSrc)) {
    throw new Error(
      `Frontend application template not found at ${frontAppSrc}`,
    );
  }

  copyDirRecursive(frontAppSrc, join(dest, 'frontend'));

  if (choices.mobile !== undefined) copyMobileTemplate(templatesDir, dest, choices.mobile);

  // No package is installed yet: the lockfile is part of every rendering
  writeProjectLockfile(dest, {
    cliVersion,
    packages: [],
    ...(choices.mobile === undefined ? {} : { mobile: choices.mobile }),
  });
}

/**
 * Records the rendered scaffold as the merge base of every later `catalyst upgrade`: the commit
 * lands on `aurora/scaffold` and `main` starts from it. Must run before the install, the
 * business-rules index generation and the codegen, so none of their output enters that commit.
 */
export function bootstrapScaffoldRepository(projectDir: string): void {
  const git = (...args: string[]): void => {
    execFileSync('git', args, { cwd: projectDir, stdio: ['ignore', 'ignore', 'inherit'] });
  };

  git('init', '-q', '-b', SCAFFOLD_BRANCH);
  git('add', '-A');
  git('commit', '-q', '-m', 'chore(scaffold): initial scaffold');
  git('switch', '-q', '-c', 'main');
}

export async function newMonorepo(
  appName: string,
  flags: { force?: boolean; mobile?: MobileApplication },
  cliVersion: string,
): Promise<void> {
  if (!appName)
    throw new Error('Project name is required to create a monorepo');

  const templatesDir = getBaseTemplatesDir();

  // 1. Render the scaffold
  renderScaffold(templatesDir, appName, cliVersion, basename(appName), flags.mobile === undefined ? {} : { mobile: flags.mobile });

  // 2. Commit it as the merge base of future upgrades, before the install adds anything
  bootstrapScaffoldRepository(appName);
  commitBoardDataVersion(templatesDir, appName);

  // 3. Run pnpm install (clean env: the CLI process's NODE_OPTIONS must not reach it)
  const cleanEnv = { ...process.env };
  delete cleanEnv.NODE_OPTIONS;

  execSync('pnpm install', { cwd: appName, env: cleanEnv, stdio: 'inherit' });

  // 4. Generate the project's own business-rules index. It needs `tsx`, which the install provides,
  // and it lands in the working tree of `main`, outside the scaffold commit
  regenerateBusinessRulesIndex(appName);

  // 5. Copy backend .env file
  const envSrc = join(templatesDir, 'backend', 'env', '.env');
  if (fs.existsSync(envSrc)) {
    fs.copyFileSync(envSrc, join(appName, 'backend', '.env'));
  }

  // 6. Generate the OAuth key pair like `catalyst keys`; `backend/.gitignore` ignores `.keys`, and
  // the scaffold commit already exists, so the keys never enter it
  writeOAuthKeyPair(join(appName, 'backend', '.keys'));

  // 7. Generate GraphQL types
  execSync('pnpm --filter aurora-back graphql:types', {
    cwd: appName,
    env: cleanEnv,
    stdio: 'inherit',
  });
}
