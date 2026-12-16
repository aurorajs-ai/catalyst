import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { computeDevPorts, readBasePorts } from './dev-ports.ts';

function git(args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

// Same root detection as scripts/dev.ts: the main checkout is the parent of the git common dir.
const worktreeRoot = git(['rev-parse', '--show-toplevel']);
const mainRoot = dirname(resolve(process.cwd(), git(['rev-parse', '--git-common-dir'])));

const readJson = (relativePath: string) => JSON.parse(readFileSync(join(worktreeRoot, relativePath), 'utf8'));
const ports = computeDevPorts(
  worktreeRoot,
  mainRoot,
  readBasePorts(readJson('frontend/angular.json'), readJson('mobile/angular.json')),
);

console.log(
  `[mobile:dev] mobile: http://localhost:${ports.mobile}   backend it talks to: http://localhost:${ports.backend}`,
);

// The backend port is baked into the bundle (`environment.local.ts` reads AURORA_BACKEND_PORT), so
// this worktree's mobile app reaches the backend that `pnpm dev` started for the same worktree.
const child = spawn(
  'pnpm',
  [
    '--filter',
    'aurora-mobile',
    'start:local',
    '--port',
    String(ports.mobile),
    '--define',
    `AURORA_BACKEND_PORT=${ports.backend}`,
  ],
  { stdio: 'inherit' },
);

child.on('exit', (code) => process.exit(code ?? 0));
