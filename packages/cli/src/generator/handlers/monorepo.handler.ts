import { execFileSync, execSync } from 'node:child_process';
import * as fs from 'node:fs';
import { join } from 'node:path';

import { SCAFFOLD_BRANCH } from '../domain/config.js';
import { writeProjectLockfile } from '../domain/project-lockfile-io.js';
import { getBaseTemplatesDir } from '../engine/template-engine.js';
import { copyDirRecursive, regenerateBusinessRulesIndex } from './handler-utils.js';
import { writeOAuthKeyPair } from './oauth-key-pair.js';

/**
 * Renders the scaffold (monorepo root, `backend/` and `frontend/` applications) into `dest`.
 * Shared by `catalyst new` and `catalyst upgrade`. It runs only the copy: the install, the `.env`
 * copy and the GraphQL codegen stay out, so their output never belongs to a rendering.
 */
export function renderScaffold(templatesDir: string, dest: string, cliVersion: string): void {
  const monorepoSrc = join(templatesDir, 'monorepo');
  if (!fs.existsSync(monorepoSrc)) {
    throw new Error(`Monorepo template not found at ${monorepoSrc}`);
  }

  copyDirRecursive(monorepoSrc, dest);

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

  // No package is installed yet: the lockfile is part of every rendering
  writeProjectLockfile(dest, { cliVersion, packages: [] });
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
  _flags: { force?: boolean },
  cliVersion: string,
): Promise<void> {
  if (!appName)
    throw new Error('Project name is required to create a monorepo');

  const templatesDir = getBaseTemplatesDir();

  // 1. Render the scaffold
  renderScaffold(templatesDir, appName, cliVersion);

  // 2. Commit it as the merge base of future upgrades, before the install adds anything
  bootstrapScaffoldRepository(appName);

  // 3. Run pnpm install (clean env to avoid inheriting ts-node loader from dev mode)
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
