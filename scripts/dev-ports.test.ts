import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { buildCorsOrigins, buildDevPanes, buildSessionCookieEnv, computeDevPorts, computePortOffset, isSameDirectory, readBasePorts } from './dev-ports.ts';

const BASE = { backend: 9080, frontend: 4200 };

describe('computePortOffset', () => {
  it('derives a deterministic offset in [1, 99] from a fixed path', () => {
    // Expected value pinned by running computePortOffset() itself against the fixed input below
    // (sha256 of the path, first 4 bytes mod 99, +1) — regenerate by calling the function directly
    // if OFFSET_RANGE/OFFSET_MIN ever change.
    assert.equal(computePortOffset('/tmp/fixed-worktree-a'), 93);
    assert.equal(computePortOffset('/tmp/fixed-worktree-b'), 78);
  });

  it('stays within the [1, 99] range for an arbitrary path', () => {
    const offset = computePortOffset('/Users/someone/Projects/aurora-catalyst/.claude/worktrees/T-1');
    assert.ok(offset >= 1 && offset <= 99, `offset ${offset} out of range`);
  });
});

describe('isSameDirectory', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dev-ports-test-'));
  const otherDir = mkdtempSync(join(tmpdir(), 'dev-ports-test-'));

  after(() => {
    rmSync(dir, { recursive: true, force: true });
    rmSync(otherDir, { recursive: true, force: true });
  });

  it('is true for the same path given twice', () => {
    assert.equal(isSameDirectory(dir, dir), true);
  });

  it('is false for two different directories', () => {
    assert.equal(isSameDirectory(dir, otherDir), false);
  });

  it('is true across a case-different path on a case-insensitive filesystem', (t) => {
    const upperCased = dir.toUpperCase();
    let sameOnDisk: boolean;
    try {
      sameOnDisk = isSameDirectory(dir, upperCased);
    } catch {
      t.skip('case-insensitive path variant does not resolve on this filesystem');
      return;
    }
    assert.equal(sameOnDisk, true);
  });
});

describe('computeDevPorts', () => {
  const mainRoot = mkdtempSync(join(tmpdir(), 'dev-ports-main-'));
  const worktreeRoot = mkdtempSync(join(tmpdir(), 'dev-ports-worktree-'));

  after(() => {
    rmSync(mainRoot, { recursive: true, force: true });
    rmSync(worktreeRoot, { recursive: true, force: true });
  });

  it('returns 9080/4200 when worktreeRoot and mainRoot are the same directory', () => {
    assert.deepEqual(computeDevPorts(mainRoot, mainRoot, BASE), { backend: 9080, frontend: 4200 });
  });

  it('returns an offset pair, different from main, for a worktree path', () => {
    const ports = computeDevPorts(worktreeRoot, mainRoot, BASE);
    assert.notEqual(ports.backend, 9080);
    assert.notEqual(ports.frontend, 4200);
    assert.equal(ports.backend - 9080, ports.frontend - 4200);
    const offset = ports.backend - 9080;
    assert.ok(offset >= 1 && offset <= 99, `offset ${offset} out of range`);
  });

  it('is stable for the same worktree path across calls', () => {
    const first = computeDevPorts(worktreeRoot, mainRoot, BASE);
    const second = computeDevPorts(worktreeRoot, mainRoot, BASE);
    assert.deepEqual(first, second);
  });

  it('derives both ports from computePortOffset(worktreeRoot), not from mainRoot', () => {
    const ports = computeDevPorts(worktreeRoot, mainRoot, BASE);
    const offset = computePortOffset(worktreeRoot);
    assert.equal(ports.backend, 9080 + offset);
    assert.equal(ports.frontend, 4200 + offset);
  });

  describe('two different worktree paths sharing the same mainRoot', () => {
    // Fixed, pre-existing paths (not mkdtempSync's random suffix) so the offsets below stay pinned
    // across runs — same inputs as the computePortOffset pinned-value test above (93 and 78).
    const worktreeA = '/tmp/fixed-worktree-a';
    const worktreeB = '/tmp/fixed-worktree-b';

    before(() => {
      mkdirSync(worktreeA, { recursive: true });
      mkdirSync(worktreeB, { recursive: true });
    });

    after(() => {
      rmSync(worktreeA, { recursive: true, force: true });
      rmSync(worktreeB, { recursive: true, force: true });
    });

    it('produces a different port pair for each worktree', () => {
      const portsA = computeDevPorts(worktreeA, mainRoot, BASE);
      const portsB = computeDevPorts(worktreeB, mainRoot, BASE);
      assert.deepEqual(portsA, { backend: 9080 + 93, frontend: 4200 + 93 });
      assert.deepEqual(portsB, { backend: 9080 + 78, frontend: 4200 + 78 });
      assert.notDeepEqual(portsA, portsB);
    });
  });
});

const angularJson = (backendPort: string | undefined, serve: Record<string, unknown> = {}) => ({
  projects: {
    frontend: {
      architect: {
        build: {
          configurations: {
            prod: {},
            local: { define: backendPort === undefined ? {} : { AURORA_BACKEND_PORT: backendPort } },
          },
        },
        serve,
      },
    },
  },
});

describe('readBasePorts', () => {
  it('reads the backend port and the frontend port declared in the local serve configuration', () => {
    const json = angularJson('8280', { configurations: { local: { port: 4290 } } });
    assert.deepEqual(readBasePorts(json), { backend: 8280, frontend: 4290 });
  });

  it('reads the frontend port from serve options when the local configuration has none', () => {
    const json = angularJson('8280', { options: { port: 4291 } });
    assert.deepEqual(readBasePorts(json), { backend: 8280, frontend: 4291 });
  });

  it('prefers the local configuration over serve options, as ng serve does', () => {
    const json = angularJson('8280', { options: { port: 4291 }, configurations: { local: { port: 4290 } } });
    assert.equal(readBasePorts(json).frontend, 4290);
  });

  it("defaults the frontend to 4200 (ng serve's own default) when no port is declared", () => {
    assert.deepEqual(readBasePorts(angularJson('9080')), { backend: 9080, frontend: 4200 });
  });

  it('fails loudly when AURORA_BACKEND_PORT is not declared', () => {
    assert.throws(() => readBasePorts(angularJson(undefined)), /AURORA_BACKEND_PORT/);
  });

  it('fails loudly when angular.json has no projects', () => {
    assert.throws(() => readBasePorts({}), /AURORA_BACKEND_PORT/);
  });
});

describe('computeDevPorts with a project-declared base', () => {
  const mainRoot = mkdtempSync(join(tmpdir(), 'dev-ports-base-main-'));
  const worktreeRoot = mkdtempSync(join(tmpdir(), 'dev-ports-base-wt-'));
  const declared = { backend: 8280, frontend: 4290 };

  after(() => {
    rmSync(mainRoot, { recursive: true, force: true });
    rmSync(worktreeRoot, { recursive: true, force: true });
  });

  it('gives the main checkout the declared pair', () => {
    assert.deepEqual(computeDevPorts(mainRoot, mainRoot, declared), declared);
  });

  it('gives a worktree the declared pair plus its own offset', () => {
    const offset = computePortOffset(worktreeRoot);
    assert.deepEqual(computeDevPorts(worktreeRoot, mainRoot, declared), {
      backend: 8280 + offset,
      frontend: 4290 + offset,
    });
  });
});

const mobileAngularJson = (serve: Record<string, unknown> = {}) => ({
  projects: { mobile: { architect: { serve } } },
});

describe('the mobile dev port', () => {
  const mainRoot = mkdtempSync(join(tmpdir(), 'dev-ports-mobile-main-'));
  const worktreeRoot = mkdtempSync(join(tmpdir(), 'dev-ports-mobile-wt-'));
  const withMobile = { ...BASE, mobile: 8100 };

  after(() => {
    rmSync(mainRoot, { recursive: true, force: true });
    rmSync(worktreeRoot, { recursive: true, force: true });
  });

  it('is read from the serve options of mobile/angular.json', () => {
    const ports = readBasePorts(angularJson('9080'), mobileAngularJson({ options: { port: 8110 } }));
    assert.deepEqual(ports, { backend: 9080, frontend: 4200, mobile: 8110 });
  });

  it("defaults to 8100 (Ionic's own default) when mobile/angular.json declares none", () => {
    assert.equal(readBasePorts(angularJson('9080'), mobileAngularJson()).mobile, 8100);
  });

  it('is absent for a project that has no mobile/angular.json', () => {
    assert.deepEqual(readBasePorts(angularJson('9080')), { backend: 9080, frontend: 4200 });
  });

  it('stays fixed on the main checkout', () => {
    assert.deepEqual(computeDevPorts(mainRoot, mainRoot, withMobile), withMobile);
  });

  it('moves a worktree by the same offset as its backend and frontend', () => {
    const offset = computePortOffset(worktreeRoot);
    assert.deepEqual(computeDevPorts(worktreeRoot, mainRoot, withMobile), {
      backend: 9080 + offset,
      frontend: 4200 + offset,
      mobile: 8100 + offset,
    });
  });

  it('leaves a project without mobile with the pair it always had', () => {
    assert.deepEqual(computeDevPorts(worktreeRoot, mainRoot, BASE), {
      backend: 9080 + computePortOffset(worktreeRoot),
      frontend: 4200 + computePortOffset(worktreeRoot),
    });
  });

  it('never collides with the backend or frontend port of any checkout, at any offset', () => {
    const offsets = Array.from({ length: 100 }, (_, offset) => offset);
    const mobilePorts = new Set(offsets.map((offset) => 8100 + offset));
    for (const offset of offsets) {
      assert.equal(mobilePorts.has(9080 + offset), false, `backend ${9080 + offset}`);
      assert.equal(mobilePorts.has(4200 + offset), false, `frontend ${4200 + offset}`);
    }
  });
});

describe('buildCorsOrigins', () => {
  it('allows only the web origin for a project without mobile', () => {
    assert.equal(buildCorsOrigins({ backend: 9100, frontend: 4220 }), 'http://localhost:4220');
  });

  it('adds the origin of the mobile dev server when the project has a mobile workspace', () => {
    assert.equal(
      buildCorsOrigins({ backend: 9100, frontend: 4220, mobile: 8120 }),
      'http://localhost:4220,http://localhost:8120',
    );
  });
});

describe('buildSessionCookieEnv', () => {
  const root = mkdtempSync(join(tmpdir(), 'dev-ports-cookie-'));
  const [mainRoot, first, second] = ['main', 'first', 'second'].map((name) => join(root, name));
  for (const dir of [mainRoot, first, second]) mkdirSync(dir);

  after(() => rmSync(root, { recursive: true, force: true }));

  it('gives the main checkout a cookie that every browser accepts on http://localhost', () => {
    assert.deepEqual(buildSessionCookieEnv(mainRoot, mainRoot), {
      OAUTH_BROWSER_SESSION_COOKIE_SECURE: 'false',
    });
  });

  it('adds a suffix per worktree, so two worktrees keep separate sessions', () => {
    assert.deepEqual(buildSessionCookieEnv(first, mainRoot), {
      OAUTH_BROWSER_SESSION_COOKIE_SECURE: 'false',
      OAUTH_BROWSER_SESSION_COOKIE_SUFFIX: String(computePortOffset(first)),
    });
    assert.equal(computePortOffset(first) === computePortOffset(second), false);
    assert.notDeepEqual(buildSessionCookieEnv(first, mainRoot), buildSessionCookieEnv(second, mainRoot));
  });
});

describe('buildDevPanes', () => {
  it('starts the core pane first, in magenta, when the root declares core:dev', () => {
    const panes = buildDevPanes({ 'core:dev': 'pnpm --filter x start:dev' }, 'pnpm front:dev');
    assert.deepEqual(panes, [
      { name: 'core', color: 'magenta', command: 'pnpm core:dev' },
      { name: 'back', color: 'blue', command: 'pnpm back:dev' },
      { name: 'front', color: 'green', command: 'pnpm front:dev' },
    ]);
  });

  it('starts only back and front when the root has no core:dev script', () => {
    const panes = buildDevPanes({ 'back:dev': 'x' }, 'pnpm front:dev --port 4291');
    assert.deepEqual(panes, [
      { name: 'back', color: 'blue', command: 'pnpm back:dev' },
      { name: 'front', color: 'green', command: 'pnpm front:dev --port 4291' },
    ]);
  });

  it('treats a missing scripts record as no core:dev', () => {
    assert.deepEqual(
      buildDevPanes(undefined, 'pnpm front:dev').map((pane) => pane.name),
      ['back', 'front'],
    );
  });
});

describe('mobile-dev.ts and dev.ts', () => {
  // Real path: the offset of a worktree derives from the path git prints
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'mobile-dev-test-')));
  const project = join(root, 'project');
  const worktree = join(root, 'worktree');
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: project });
  const angularJson = (backend: string, port: number) =>
    JSON.stringify({
      projects: {
        app: {
          architect: {
            build: { configurations: { local: { define: { AURORA_BACKEND_PORT: backend } } } },
            serve: { options: { port } },
          },
        },
      },
    });
  // A `pnpm` first on the PATH that prints what it was asked to run
  const run = (cwd: string, script = 'mobile-dev.ts') =>
    execFileSync(join(import.meta.dirname, '../node_modules/.bin/tsx'), [`scripts/${script}`], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${join(root, 'bin')}:${process.env.PATH}` },
    });

  before(() => {
    for (const dir of ['bin', 'project/scripts', 'project/frontend', 'project/mobile']) {
      mkdirSync(join(root, dir), { recursive: true });
    }
    writeFileSync(join(root, 'bin/pnpm'), '#!/bin/sh\necho "pnpm $*"\n', { mode: 0o755 });
    writeFileSync(
      join(root, 'bin/concurrently'),
      '#!/bin/sh\necho "cookie secure=$OAUTH_BROWSER_SESSION_COOKIE_SECURE suffix=$OAUTH_BROWSER_SESSION_COOKIE_SUFFIX"\n',
      { mode: 0o755 },
    );
    for (const script of ['dev-ports.ts', 'dev.ts', 'mobile-dev.ts']) {
      copyFileSync(join(import.meta.dirname, script), join(project, 'scripts', script));
    }
    writeFileSync(join(project, 'package.json'), '{ "type": "module" }');
    writeFileSync(join(project, 'frontend/angular.json'), angularJson('9080', 4200));
    writeFileSync(join(project, 'mobile/angular.json'), angularJson('8080', 8100));
    git('init', '-q');
    git('add', '-A');
    git('commit', '-qm', 'init');
    git('worktree', 'add', '-q', worktree);
  });

  after(() => rmSync(root, { recursive: true, force: true }));

  it('leaves the main checkout the backend port that mobile/angular.json declares', () => {
    const output = run(project);

    assert.match(output, /backend it talks to: http:\/\/localhost:8080\n/);
    assert.match(output, /pnpm --filter aurora-mobile start:local\n/);
  });

  it('gives a worktree the port pnpm dev assigns to its backend', () => {
    const ports = computeDevPorts(worktree, project, { backend: 9080, frontend: 4200, mobile: 8100 });
    const output = run(worktree);

    assert.match(output, new RegExp(`backend it talks to: http://localhost:${ports.backend}\\n`));
    assert.match(
      output,
      new RegExp(`start:local --port ${ports.mobile} --define AURORA_BACKEND_PORT=${ports.backend}\\n`),
    );
  });

  it('starts the main checkout with the insecure cookie for http://localhost', () => {
    assert.match(run(project, 'dev.ts'), /cookie secure=false suffix=\n/);
  });

  it('starts a worktree with a cookie name of its own', () => {
    assert.match(run(worktree, 'dev.ts'), new RegExp(`cookie secure=false suffix=${computePortOffset(worktree)}\n`));
  });
});
