import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import { join } from 'node:path';

import type { ProjectType } from '../domain/project-config.js';

import { getBaseTemplatesDir } from '../engine/template-engine.js';
import { copyDirRecursive } from './handler-utils.js';

const WORKSPACE_MAP: Record<
  ProjectType,
  { back: string; backFilter: string; front: string }
> = {
  lite: {
    back: 'backend-lite',
    backFilter: 'aurora-lite-back',
    front: 'frontend-lite',
  },
  standard: {
    back: 'backend',
    backFilter: 'aurora-back',
    front: 'frontend',
  },
};

export async function newMonorepo(
  appName: string,
  _flags: { context?: string; force?: boolean },
): Promise<void> {
  if (!appName)
    throw new Error('Project name is required to create a monorepo');

  const templatesDir = getBaseTemplatesDir();
  const context = (_flags.context ?? 'standard') as ProjectType;
  const { back, backFilter, front } = WORKSPACE_MAP[context];

  // 1. Copy monorepo scaffold
  const monorepoSrc = join(templatesDir, 'monorepo');
  if (!fs.existsSync(monorepoSrc)) {
    throw new Error(`Monorepo template not found at ${monorepoSrc}`);
  }

  copyDirRecursive(monorepoSrc, appName);

  // 2. Copy backend application template
  const backAppSrc = join(templatesDir, back, 'application');
  if (!fs.existsSync(backAppSrc)) {
    throw new Error(`Backend application template not found at ${backAppSrc}`);
  }

  copyDirRecursive(backAppSrc, join(appName, back));

  // 3. Copy frontend application template
  const frontAppSrc = join(templatesDir, front, 'application');
  if (!fs.existsSync(frontAppSrc)) {
    throw new Error(`Frontend application template not found at ${frontAppSrc}`);
  }

  copyDirRecursive(frontAppSrc, join(appName, front));

  // 4. Rewrite pnpm-workspace.yaml with only relevant workspaces
  const workspacePath = join(appName, 'pnpm-workspace.yaml');
  const workspaceContent = [
    'packages:',
    `  - "${back}"`,
    `  - "${front}"`,
    '',
    'onlyBuiltDependencies:',
    '  - "@nestjs/core"',
    '  - esbuild',
    '  - sharp',
    '  - "@parcel/watcher"',
    '  - lmdb',
    '  - msgpackr-extract',
    '  - bcrypt',
    '',
  ].join('\n');

  fs.writeFileSync(workspacePath, workspaceContent, 'utf8');

  // 5. Run pnpm install (clean env to avoid inheriting ts-node loader from dev mode)
  const cleanEnv = { ...process.env };
  delete cleanEnv.NODE_OPTIONS;

  execSync('pnpm install', { cwd: appName, env: cleanEnv, stdio: 'inherit' });

  // 6. Copy backend .env file
  const envSrc = join(templatesDir, back, 'env', '.env');
  if (fs.existsSync(envSrc)) {
    fs.copyFileSync(envSrc, join(appName, back, '.env'));
  }

  // 7. Generate GraphQL types
  execSync(`pnpm --filter ${backFilter} graphql:types`, {
    cwd: appName,
    env: cleanEnv,
    stdio: 'inherit',
  });
}
