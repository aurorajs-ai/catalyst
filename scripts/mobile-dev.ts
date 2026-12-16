import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { computeDevPorts, isSameDirectory, readBasePorts } from './dev-ports.ts';

function git(args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

// Same root detection as scripts/dev.ts: the main checkout is the parent of the git common dir.
const worktreeRoot = git(['rev-parse', '--show-toplevel']);
const mainRoot = dirname(resolve(process.cwd(), git(['rev-parse', '--git-common-dir'])));

const readJson = (relativePath: string) => JSON.parse(readFileSync(join(worktreeRoot, relativePath), 'utf8'));
const mobileAngularJson = readJson('mobile/angular.json');
// As in scripts/dev.ts, the main checkout runs on what `angular.json` declares: the port of its
// backend comes from backend/.env, and only a worktree gets a computed one.
const isMainCheckout = isSameDirectory(worktreeRoot, mainRoot);
const ports = isMainCheckout
  ? readBasePorts(mobileAngularJson, mobileAngularJson)
  : computeDevPorts(worktreeRoot, mainRoot, readBasePorts(readJson('frontend/angular.json'), mobileAngularJson));

console.log(
  `[mobile:dev] mobile: http://localhost:${ports.mobile}   backend it talks to: http://localhost:${ports.backend}`,
);

// The backend port is baked into the bundle (`environment.local.ts` reads AURORA_BACKEND_PORT), so
// a worktree's mobile app reaches the backend that `pnpm dev` started for the same worktree.
const worktreeFlags = isMainCheckout
  ? []
  : ['--port', String(ports.mobile), '--define', `AURORA_BACKEND_PORT=${ports.backend}`];

const child = spawn('pnpm', ['--filter', 'aurora-mobile', 'start:local', ...worktreeFlags], { stdio: 'inherit' });

child.on('exit', (code) => process.exit(code ?? 0));
