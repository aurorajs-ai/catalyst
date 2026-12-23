import { createHash } from 'node:crypto';
import { statSync } from 'node:fs';

export interface DevPorts {
  backend: number;
  frontend: number;
  // Present only where the project has a `mobile/` workspace.
  mobile?: number;
}

// `ng serve`'s own default, used when the project declares no frontend port.
const NG_SERVE_DEFAULT_PORT = 4200;

// Ionic's own default, used when `mobile/angular.json` declares no serve port. With offsets of
// 0..99 its range (8100-8199) stays clear of the backend (9080+) and frontend (4200+) ranges.
const IONIC_SERVE_DEFAULT_PORT = 8100;

// Offsets are 1..99 so a worktree never lands on the main checkout's own pair (offset 0).
const OFFSET_MIN = 1;
const OFFSET_RANGE = 99;

/**
 * True when both paths resolve to the same directory on disk (same device + inode), mirroring
 * the `test -ef` comparison in scripts/worktree-link.sh. A plain string compare is not enough:
 * the same repo can be reachable under two differently-cased paths on a case-insensitive
 * filesystem (macOS default), which would misclassify the main checkout as a worktree.
 */
export function isSameDirectory(a: string, b: string): boolean {
  const statA = statSync(a);
  const statB = statSync(b);
  return statA.dev === statB.dev && statA.ino === statB.ino;
}

/**
 * Deterministic offset in [1, 99] derived from the worktree root path. Stable for the same
 * path across runs; no free-port probing and no fallback — a collision between two worktrees
 * surfaces as a visible EADDRINUSE, which is acceptable (project rule: no safety net over a
 * visible failure).
 */
export function computePortOffset(worktreeRoot: string): number {
  const hash = createHash('sha256').update(worktreeRoot).digest();
  return (hash.readUInt32BE(0) % OFFSET_RANGE) + OFFSET_MIN;
}

interface AngularTarget {
  options?: { port?: number };
  configurations?: Record<string, { port?: number; define?: Record<string, string> }>;
}

interface AngularJson {
  projects?: Record<string, { architect?: Record<string, AngularTarget> }>;
}

function readServePort(angularJson: AngularJson, fallback: number): number {
  return (
    Object.values(angularJson.projects ?? {})
      .map((project) => {
        const serve = project.architect?.serve;
        return serve?.configurations?.local?.port ?? serve?.options?.port;
      })
      .find((port) => port !== undefined) ?? fallback
  );
}

/**
 * Extracts the main checkout's port pair from a parsed `frontend/angular.json`, which is where
 * every project already declares them. Backend: `AURORA_BACKEND_PORT` of the `local` build
 * configuration (the one `front:dev` serves). Frontend: the `serve` port — the `local`
 * configuration wins over `options`, as in `ng serve --configuration local` — else 4200.
 * A missing backend port throws: no fallback over a visible misconfiguration.
 * With the `angular.json` of `mobile/`, the result also carries the serve port of that workspace.
 */
export function readBasePorts(angularJson: AngularJson, mobileAngularJson?: AngularJson): DevPorts {
  const projects = Object.values(angularJson.projects ?? {});
  const backendDeclared = projects
    .map((project) => project.architect?.build?.configurations?.local?.define?.AURORA_BACKEND_PORT)
    .find((port) => port !== undefined);
  if (backendDeclared === undefined) {
    throw new Error(
      'frontend/angular.json declares no AURORA_BACKEND_PORT in architect.build.configurations.local.define',
    );
  }
  const backend = Number(backendDeclared);
  if (!Number.isInteger(backend)) {
    throw new Error(`AURORA_BACKEND_PORT must be an integer, got "${backendDeclared}"`);
  }
  const frontend = readServePort(angularJson, NG_SERVE_DEFAULT_PORT);
  if (mobileAngularJson === undefined) return { backend, frontend };
  return { backend, frontend, mobile: readServePort(mobileAngularJson, IONIC_SERVE_DEFAULT_PORT) };
}

/**
 * Computes the dev port pair for a worktree. The main checkout (worktreeRoot and mainRoot are
 * the same directory) keeps `base`; any other worktree gets base+N for its own deterministic
 * offset N, the same N for every port.
 */
export function computeDevPorts(worktreeRoot: string, mainRoot: string, base: DevPorts): DevPorts {
  if (isSameDirectory(worktreeRoot, mainRoot)) {
    return { ...base };
  }
  const offset = computePortOffset(worktreeRoot);
  return {
    backend: base.backend + offset,
    frontend: base.frontend + offset,
    ...(base.mobile !== undefined && { mobile: base.mobile + offset }),
  };
}

/**
 * The browser origins the backend of a worktree must allow (`APP_CORS_ORIGIN`): the web
 * application and, where the project has a `mobile/` workspace, its dev server. A device build
 * that serves its own bundle sends `https://localhost` (Android) or `capacitor://localhost` (iOS)
 * instead; those belong to the environment, see `mobile/README.md`.
 */
export function buildCorsOrigins(ports: DevPorts): string {
  const origins = [`http://localhost:${ports.frontend}`];
  if (ports.mobile !== undefined) origins.push(`http://localhost:${ports.mobile}`);
  return origins.join(',');
}

/**
 * The browser session cookie for `pnpm dev`. Every checkout is served over `http://localhost`,
 * where Safari drops a `Secure` cookie (WebKit bug 232088). Cookies ignore the port, so each
 * worktree also gets its own name: a sign-in in one would end the session of the other.
 */
export function buildSessionCookieEnv(worktreeRoot: string, mainRoot: string): Record<string, string> {
  return {
    OAUTH_BROWSER_SESSION_COOKIE_SECURE: 'false',
    ...(!isSameDirectory(worktreeRoot, mainRoot) && {
      OAUTH_BROWSER_SESSION_COOKIE_SUFFIX: String(computePortOffset(worktreeRoot)),
    }),
  };
}

export interface DevPane {
  name: string;
  color: string;
  command: string;
}

/**
 * Panes `pnpm dev` runs under `concurrently`. The framework watcher pane exists only where the
 * root `package.json` declares `core:dev` (this repository); a scaffolded project has no such
 * script, so it gets back and front only.
 */
export function buildDevPanes(rootScripts: Record<string, string> | undefined, frontCommand: string): DevPane[] {
  const hasCoreDev = Boolean(rootScripts?.['core:dev']);
  return [
    ...(hasCoreDev ? [{ name: 'core', color: 'magenta', command: 'pnpm core:dev' }] : []),
    { name: 'back', color: 'blue', command: 'pnpm back:dev' },
    { name: 'front', color: 'green', command: frontCommand },
  ];
}
