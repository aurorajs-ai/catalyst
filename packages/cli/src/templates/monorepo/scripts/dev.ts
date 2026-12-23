import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import {
  buildCorsOrigins,
  buildDevPanes,
  buildSessionCookieEnv,
  computeDevPorts,
  isSameDirectory,
  readBasePorts,
} from './dev-ports.ts';

function git(args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

// Mirrors scripts/worktree-link.sh's `MAIN="$(cd "$(git rev-parse --git-common-dir)/.." && pwd -P)"`:
// `--git-common-dir` prints ".git" (relative to cwd) from the main checkout's own root, and an
// absolute path from a worktree — `resolve()` against cwd normalizes both before taking dirname.
const worktreeRoot = git(['rev-parse', '--show-toplevel']);
const gitCommonDir = resolve(process.cwd(), git(['rev-parse', '--git-common-dir']));
const mainRoot = dirname(gitCommonDir);
const isMainCheckout = isSameDirectory(worktreeRoot, mainRoot);

const readJson = (relativePath: string) => JSON.parse(readFileSync(join(worktreeRoot, relativePath), 'utf8'));
// A project without `mobile/` (a scaffold) gets no mobile port and no extra origin
const mobileAngularJson = existsSync(join(worktreeRoot, 'mobile/angular.json'))
  ? readJson('mobile/angular.json')
  : undefined;
const basePorts = readBasePorts(readJson('frontend/angular.json'), mobileAngularJson);
const ports = computeDevPorts(worktreeRoot, mainRoot, basePorts);
const frontendOrigin = `http://localhost:${ports.frontend}`;

console.log(`[dev] backend: http://localhost:${ports.backend}   frontend: ${frontendOrigin}`);

// process.env wins over .env in @nestjs/config (no `override` option set in
// backend/src/@aurora/shared.module.ts), so these values would replace the shared backend/.env —
// ports and URLs only for a worktree, whose backend/.env is a symlink to the main checkout's. The
// cookie settings go to every checkout: they belong to `http://localhost`, not to a checkout.
const backendEnv: NodeJS.ProcessEnv = {
  ...process.env,
  ...buildSessionCookieEnv(worktreeRoot, mainRoot),
  ...(!isMainCheckout && {
    APP_PORT: String(ports.backend),
    APP_CORS_ORIGIN: buildCorsOrigins(ports),
    APP_FRONTEND_URL: frontendOrigin,
    OAUTH_SIGN_IN_FRONTEND_URL: frontendOrigin,
    OAUTH_REDIRECT_URI: `${frontendOrigin}/callback`,
  }),
};

// `pnpm front:dev --port <n> --define KEY=value` (no `--`) forwards the extra flags straight
// through the nested `pnpm --filter aurora-front start:local` to `ng serve`'s own named options —
// only needed for a worktree's own port pair; the main checkout uses angular.json's defaults.
const frontCommand = isMainCheckout
  ? 'pnpm front:dev'
  : `pnpm front:dev --port ${ports.frontend} --define AURORA_BACKEND_PORT=${ports.backend}`;

const panes = buildDevPanes(readJson('package.json').scripts, frontCommand);

const child = spawn(
  'concurrently',
  [
    '-n',
    panes.map((pane) => pane.name).join(','),
    '-c',
    panes.map((pane) => pane.color).join(','),
    ...panes.map((pane) => pane.command),
  ],
  { stdio: 'inherit', env: backendEnv },
);

child.on('exit', (code) => process.exit(code ?? 0));
