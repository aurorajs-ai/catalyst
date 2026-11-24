/**
 * TDD spec for `scripts/release-helpers.ts`.
 *
 * Runner: `node --import tsx --test scripts/release-helpers.test.ts`
 * (executed from the repo root; tsx is a root devDependency)
 *
 * This file replaces `release-core-back.test.ts` (design.md D3): the pure decision functions —
 * `parseBumpSelection`, `assertPublishablePackage`, `tagNameFor` — move here unchanged, migrated
 * from that file. What is new is `releasePackage`, the shared orchestration both
 * `release-core-back.ts` and `release-core-front.ts` now call instead of duplicating the
 * build → test → bump → publish → commit → tag → push sequence.
 *
 * `releasePackage` still performs REAL side effects — a git status check, a package.json write —
 * so this is not a pure-function test in the usual sense. What makes it testable without touching
 * a real registry or a real remote is dependency injection: `run` (the command executor) and
 * `askBumpType` (the interactive prompt) are parameters, not module-level singletons. The entry
 * points supply the real ones; this file supplies spies.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  assertPublishablePackage,
  assertTagIsFree,
  ensureRegistryAuth,
  frameworkSolutionManifests,
  parseBumpSelection,
  parseWhoamiUsername,
  probeRegistryAuth,
  releasePackage,
  tagNameFor,
} from './release-helpers.js';
import type { RegistryProbeResult, RunFn } from './release-helpers.js';

/** A probe spy that always reports a valid session — the neutral default for tests whose focus is
 * elsewhere (build order, tag naming, prepack wiring…), not the auth guard itself. */
const alwaysAuthenticated =
  (username = 'test-user'): ((cwd: string) => RegistryProbeResult) =>
  (): RegistryProbeResult => ({ username, diagnostic: null });

/** Writes a package.json fixture to a temp dir and returns its path. */
const writePackageJson = (content: Record<string, unknown>): string => {
  const dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'release-helpers-test-'));
  const filePath = path.join(dir, 'package.json');
  fs.writeFileSync(filePath, JSON.stringify(content, null, 2) + '\n', 'utf8');

  return filePath;
};

// ── parseBumpSelection (migrated unchanged from release-core-back.test.ts) ────

describe('parseBumpSelection', () => {
  describe('numbered choices, matching the shell `select` menu it replaces', () => {
    it('1 is patch', () => {
      assert.equal(parseBumpSelection('1'), 'patch');
    });

    it('2 is minor', () => {
      assert.equal(parseBumpSelection('2'), 'minor');
    });

    it('3 is major', () => {
      assert.equal(parseBumpSelection('3'), 'major');
    });

    it('4 cancels', () => {
      assert.equal(parseBumpSelection('4'), 'cancel');
    });
  });

  describe('the words themselves', () => {
    it('accepts patch / minor / major / cancel spelled out', () => {
      assert.equal(parseBumpSelection('patch'), 'patch');
      assert.equal(parseBumpSelection('minor'), 'minor');
      assert.equal(parseBumpSelection('major'), 'major');
      assert.equal(parseBumpSelection('cancel'), 'cancel');
    });

    it('is case-insensitive and ignores surrounding whitespace', () => {
      assert.equal(parseBumpSelection('  MAJOR \n'), 'major');
    });
  });

  describe('anything else is a re-prompt, never a guess', () => {
    it('rejects an unknown word', () => {
      assert.equal(parseBumpSelection('mayor'), null);
    });

    it('rejects an out-of-range number', () => {
      assert.equal(parseBumpSelection('5'), null);
    });

    it('rejects an empty answer — a bare Enter must not publish anything', () => {
      assert.equal(parseBumpSelection(''), null);
    });

    it('rejects an explicit version: this menu bumps, it does not set', () => {
      assert.equal(parseBumpSelection('1.2.3'), null);
    });
  });
});

// ── assertPublishablePackage (migrated unchanged) ─────────────────────────────

describe('assertPublishablePackage', () => {
  it('accepts a package that is not private', () => {
    const filePath = writePackageJson({
      name: '@aurorajs.dev/core-back',
      version: '2.1.2',
      publishConfig: { access: 'public' },
    });

    assert.doesNotThrow(() => assertPublishablePackage(filePath));
  });

  it('refuses a private package — the product line is never published', () => {
    const filePath = writePackageJson({ name: 'aurora-back', version: '0.0.1', private: true });

    assert.throws(() => assertPublishablePackage(filePath), /aurora-back/);
  });

  it('explains why, so whoever trips it understands the two version lines', () => {
    const filePath = writePackageJson({ name: 'aurora-front', version: '0.0.1', private: true });

    assert.throws(() => assertPublishablePackage(filePath), /private|publish/i);
  });

  it('refuses a package.json with no version to bump', () => {
    const filePath = writePackageJson({ name: '@scope/thing' });

    assert.throws(() => assertPublishablePackage(filePath), /version/i);
  });
});

// ── tagNameFor (migrated unchanged) ───────────────────────────────────────────

describe('tagNameFor', () => {
  it('namespaces the tag with the unscoped package name', () => {
    assert.equal(tagNameFor('@aurorajs.dev/core-back', '3.0.0'), 'core-back-v3.0.0');
  });

  it('handles an unscoped package name', () => {
    assert.equal(tagNameFor('some-lib', '1.0.0'), 'some-lib-v1.0.0');
  });

  it('never produces the product line’s tag shape', () => {
    const tag = tagNameFor('@aurorajs.dev/core-front', '1.2.3');

    assert.ok(!/^v\d/.test(tag), `"${tag}" collides with the product tag namespace`);
  });

  it('namespaces the CLI tag under catalyst-cli-, not the bare product vX.Y.Z (5.5)', () => {
    // publish.sh (retired) tagged `v$VERSION` — the PRODUCT version line's namespace
    // (bump-version.ts). Same collision already fixed for core-back in phase 1.
    assert.equal(tagNameFor('@aurorajs.dev/catalyst-cli', '1.2.0'), 'catalyst-cli-v1.2.0');
  });
});

// ── packages/cli/package.json — prepack builds before packing (5.1) ───────────

describe('packages/cli/package.json', () => {
  const cliPackageJsonPath = path.resolve(
    import.meta.dirname,
    '..',
    'packages',
    'cli',
    'package.json',
  );

  it('prepack runs the build, not just the oclif manifest/readme regeneration', () => {
    // Before this change: `"prepack": "oclif manifest && oclif readme --multi"` — publishes
    // whatever `dist/` happens to be on disk. `prepack` runs on EVERY `npm pack`/`pnpm publish`,
    // so this is the one place that closes every path at once (design.md D2).
    const pkg = JSON.parse(fs.readFileSync(cliPackageJsonPath, 'utf8')) as { scripts?: Record<string, string> };
    const prepack = pkg.scripts?.prepack ?? '';

    assert.match(
      prepack,
      /(?:^|&&)\s*(?:pnpm(?:\s+run)?\s+)?build\b/,
      `packages/cli's prepack script ("${prepack}") must run the build step before packing`,
    );
  });

  it('does not declare a prepare script (D5 — the CLI must not build on every workspace install)', () => {
    const pkg = JSON.parse(fs.readFileSync(cliPackageJsonPath, 'utf8')) as { scripts?: Record<string, string> };

    assert.equal(pkg.scripts?.prepare, undefined);
  });
});

// ── releasePackage — the shared orchestration (design.md D2/D3) ───────────────

/** A git repo with one clean commit, so `assertCleanWorkingTree` passes without touching disk I/O
 * beyond what the test itself sets up. */
const makeCleanRepoWithPackage = (
  pkg: Record<string, unknown>,
): { repoRoot: string; packageDir: string; packageJsonPath: string } => {
  const repoRoot = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'release-pkg-repo-'));
  execFileSync('git', ['init', '--initial-branch=main'], { cwd: repoRoot });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: repoRoot });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: repoRoot });

  const packageDir = path.join(repoRoot, 'packages', 'core-front');
  fs.mkdirSync(packageDir, { recursive: true });
  const packageJsonPath = path.join(packageDir, 'package.json');
  fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

  execFileSync('git', ['add', '.'], { cwd: repoRoot });
  execFileSync('git', ['commit', '-m', 'chore: initial fixture commit'], { cwd: repoRoot });

  return { repoRoot, packageDir, packageJsonPath };
};

// ── parseWhoamiUsername — the pure decision `probeRegistryAuth` delegates to ──

describe('parseWhoamiUsername', () => {
  it('returns the username as-is', () => {
    assert.equal(parseWhoamiUsername('carlos'), 'carlos');
  });

  it('trims the trailing newline `pnpm whoami` prints', () => {
    // Kills a mutation that drops the `.trim()`: without it this would return 'carlos\n'.
    assert.equal(parseWhoamiUsername('carlos\n'), 'carlos');
  });

  it('returns null for empty stdout — no session', () => {
    // Kills a mutation that returns the raw (possibly empty) stdout unconditionally, which would
    // make an empty capture read as a valid session instead of "no session".
    assert.equal(parseWhoamiUsername(''), null);
  });

  it('returns null for whitespace-only stdout', () => {
    assert.equal(parseWhoamiUsername('   \n\t  '), null);
  });
});

// ── probeRegistryAuth — the real `pnpm whoami` probe ───────────────────────────

describe('probeRegistryAuth', () => {
  it('returns a null username instead of throwing when the underlying command fails', () => {
    // A cwd that does not exist makes `pnpm whoami` fail to even spawn — this never reaches the
    // network, so it never touches the real registry.
    const missingCwd = path.join(fs.realpathSync(os.tmpdir()), 'release-helpers-auth-probe-missing');

    const result = probeRegistryAuth(missingCwd);

    assert.equal(result.username, null);
  });
});

// ── ensureRegistryAuth — the pre-flight guard (chore/release-auth-preflight) ──

describe('ensureRegistryAuth', () => {
  it('returns the username without running `npm login` when a session already exists', () => {
    const probeCwds: string[] = [];
    const probeAuth = (cwd: string): RegistryProbeResult => {
      probeCwds.push(cwd);
      return { username: 'carlos', diagnostic: null };
    };
    const runCalls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run: RunFn = (command, args, cwd) => {
      runCalls.push({ command, args, cwd });
    };

    const username = ensureRegistryAuth('/some/package/dir', run, probeAuth);

    assert.equal(username, 'carlos');
    assert.deepEqual(probeCwds, ['/some/package/dir'], 'a valid session must not re-probe');
    assert.ok(
      !runCalls.some((call) => call.command === 'npm' && call.args.includes('login')),
      'npm login must never run when a session already exists',
    );
  });

  it('runs `npm login` exactly once when no session exists, then returns the re-probed username', () => {
    let probeCallCount = 0;
    const probeAuth = (): RegistryProbeResult => {
      probeCallCount += 1;
      return probeCallCount === 1 ? { username: null, diagnostic: null } : { username: 'carlos', diagnostic: null };
    };
    const runCalls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run: RunFn = (command, args, cwd) => {
      runCalls.push({ command, args, cwd });
    };

    const username = ensureRegistryAuth('/some/package/dir', run, probeAuth);

    assert.equal(username, 'carlos');
    const loginCalls = runCalls.filter(
      (call) => call.command === 'npm' && call.args.includes('login'),
    );
    assert.equal(loginCalls.length, 1, 'npm login must run exactly once');
    assert.equal(loginCalls[0]?.cwd, '/some/package/dir');
  });

  it('throws when the session is still missing after `npm login` — does not swallow the failure', () => {
    const probeAuth = (): RegistryProbeResult => ({ username: null, diagnostic: null });
    const runCalls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run: RunFn = (command, args, cwd) => {
      runCalls.push({ command, args, cwd });
    };

    assert.throws(() => ensureRegistryAuth('/some/package/dir', run, probeAuth), /npm login/i);
    assert.equal(
      runCalls.filter((call) => call.command === 'npm' && call.args.includes('login')).length,
      1,
      'login must still have been attempted exactly once before giving up',
    );
  });

  it('surfaces the probe\'s diagnostic line in the thrown message, instead of a generic "not logged in"', () => {
    // Concrete bad path this guards against: an offline corepack cannot fetch the pinned pnpm, the
    // probe fails for a reason `npm login` cannot fix, and a generic "run npm login" message would
    // send the reader down a dead end. The diagnostic line must reach them instead.
    const diagnostic = '[ERR_PNPM_WHOAMI_UNAUTHORIZED] You must be logged in to use whoami';
    const probeAuth = (): RegistryProbeResult => ({ username: null, diagnostic });
    const run: RunFn = () => {};

    assert.throws(() => ensureRegistryAuth('/some/package/dir', run, probeAuth), (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, new RegExp(diagnostic.replace(/[[\]]/g, '\\$&')));
      return true;
    });
  });

  it('routes a failing `npm login` itself into the guard\'s own error, not the raw child-process failure', () => {
    // `npm login` can fail on its own (Ctrl-C, an abandoned browser flow, no TTY). Without a
    // try/catch around the `runCommand` call, that raw failure — a totally different message —
    // would propagate unchanged instead of the guard's own "could not establish a session" text.
    let probeCallCount = 0;
    const probeAuth = (): RegistryProbeResult => {
      probeCallCount += 1;
      return { username: null, diagnostic: null };
    };
    const run: RunFn = (command, args) => {
      if (command === 'npm' && args.includes('login')) {
        throw new Error('some raw child-process failure unrelated to the guard');
      }
    };

    assert.throws(() => ensureRegistryAuth('/some/package/dir', run, probeAuth), (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /no se pudo establecer/i);
      assert.ok(
        !/raw child-process failure/.test(error.message),
        'the raw npm login failure must not leak through — it must be routed into the guard\'s own message',
      );
      return true;
    });
    assert.equal(probeCallCount, 1, 'must not re-probe after `npm login` itself throws');
  });
});

describe('releasePackage', () => {
  it('publishes with `pnpm publish`, never `npm publish` — publishConfig.directory is a pnpm-only extension (design.md D2)', async () => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth: alwaysAuthenticated(),
    });

    const publishCalls = calls.filter((call) => call.args.includes('publish'));
    assert.equal(publishCalls.length, 1, 'expected exactly one publish invocation');
    assert.equal(
      publishCalls[0]?.command,
      'pnpm',
      'publish must run through pnpm, not npm — npm silently ignores publishConfig.directory',
    );
    assert.ok(
      !calls.some((call) => call.command === 'npm'),
      `no step of the release may shell out to npm, got: ${JSON.stringify(calls)}`,
    );
  });

  it('passes --no-git-checks, because publish now runs against a deliberately dirty tree (the bump, uncommitted) and from a feature branch', async () => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth: alwaysAuthenticated(),
    });

    const publishCalls = calls.filter((call) => call.args.includes('publish'));
    assert.ok(
      publishCalls[0]?.args.includes('--no-git-checks'),
      'publish must pass --no-git-checks — it now runs BEFORE the commit, against a tree the ' +
        "version bump has deliberately left dirty, so pnpm's clean-tree check would reject it; " +
        "and this repo releases from feature branches, so pnpm's branch check would reject a " +
        'normal release too',
    );
  });

  it('runs the publish step from the package directory, so publishConfig.directory redirects it', async () => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth: alwaysAuthenticated(),
    });

    const publishCall = calls.find((call) => call.args.includes('publish'));
    assert.equal(publishCall?.cwd, packageDir);
  });

  it('runs build and test from the package directory, not via `pnpm --filter` from the repo root', async () => {
    // `--filter <name>` run from `repoRoot` requires the package to be a pnpm workspace member.
    // `packages/cli` deliberately is not one (design.md — its dependency graph must stay isolated
    // from core-back/core-front's peer resolution), so `--filter` over it prints "No projects
    // matched the filters" and exits 0 having built and tested NOTHING — a silent no-op that would
    // let `release:cli` "succeed" without ever running the CLI's own suite. Running the script
    // directly from `packageDir` works identically for a workspace member (pnpm only needs the
    // cwd to find the right `package.json`) and also works for a package outside the workspace.
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth: alwaysAuthenticated(),
    });

    const buildCall = calls.find((call) => call.args.includes('build'));
    const testCall = calls.find((call) => call.args.includes('test'));

    assert.ok(buildCall, 'expected a build invocation');
    assert.ok(testCall, 'expected a test invocation');
    assert.equal(buildCall?.cwd, packageDir, 'build must run from the package directory');
    assert.equal(testCall?.cwd, packageDir, 'test must run from the package directory');
    assert.ok(
      !buildCall?.args.includes('--filter'),
      `build must not use --filter, got: ${JSON.stringify(buildCall?.args)}`,
    );
    assert.ok(
      !testCall?.args.includes('--filter'),
      `test must not use --filter, got: ${JSON.stringify(testCall?.args)}`,
    );
  });

  it('runs the package prepack script (if declared) before publishing and before committing, so its regenerated files reach both', async () => {
    // packages/cli's prepack (`oclif readme --multi`) rewrites tracked README.md/docs/*. Run
    // explicitly here, deterministically, its output is on disk in time for both the publish
    // (below) and the commit (further below) that stages this release. Simulated here with a
    // fixture `prepack` script — the spy never actually runs a shell, only records the call.
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/catalyst-cli',
      version: '1.1.0',
      publishConfig: { access: 'public' },
      scripts: { build: 'true', test: 'true', prepack: 'true' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await releasePackage({
      repoRoot,
      slug: 'cli',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth: alwaysAuthenticated(),
    });

    const prepackIndex = calls.findIndex(
      (call) => call.command === 'pnpm' && call.args.includes('prepack'),
    );
    const publishIndex = calls.findIndex((call) => call.args.includes('publish'));
    const commitIndex = calls.findIndex((call) => call.args.includes('commit'));

    assert.ok(prepackIndex !== -1, 'expected a prepack invocation');
    assert.equal(calls[prepackIndex]?.cwd, packageDir, 'prepack must run from the package directory');
    assert.ok(
      prepackIndex < publishIndex,
      'prepack must run BEFORE publish, so the published tarball includes its regenerated files',
    );
    assert.ok(
      prepackIndex < commitIndex,
      'prepack must run BEFORE the commit, so any file it regenerates is part of that same commit',
    );
  });

  it('stages the whole package directory, not just package.json, ahead of the commit', async () => {
    // prepack may modify tracked files other than package.json (README.md, docs/*) — `git add
    // packageJsonPath` alone would leave those unstaged and out of the release commit.
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth: alwaysAuthenticated(),
    });

    const addCall = calls.find((call) => call.command === 'git' && call.args.includes('add'));
    assert.deepEqual(addCall?.args, ['add', packageDir]);
  });

  // ── publish runs BEFORE the git writes (chore/release-auth-preflight, round 3) ─

  it('publish runs before commit, tag, and both pushes — so a rejected publish leaves nothing to clean up', async () => {
    // Pins the ORDER itself, not just that publish happens: moving `pnpm publish` back below the
    // tag (the old, pre-this-change sequence) would leave every other test in this suite green —
    // none of them assert relative position. This is the one test that would catch that
    // regression.
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth: alwaysAuthenticated(),
    });

    const publishIndex = calls.findIndex((call) => call.args.includes('publish'));
    const commitIndex = calls.findIndex(
      (call) => call.command === 'git' && call.args.includes('commit'),
    );
    const tagIndex = calls.findIndex((call) => call.command === 'git' && call.args.includes('tag'));
    const pushIndices = calls
      .map((call, index) => ({ call, index }))
      .filter(({ call }) => call.command === 'git' && call.args.includes('push'))
      .map(({ index }) => index);

    assert.notEqual(publishIndex, -1, 'expected a publish invocation');
    assert.notEqual(commitIndex, -1, 'expected a commit invocation');
    assert.notEqual(tagIndex, -1, 'expected a tag invocation');
    assert.equal(pushIndices.length, 2, 'expected both the branch push and the tag push');

    assert.ok(publishIndex < commitIndex, 'publish must run before the commit');
    assert.ok(publishIndex < tagIndex, 'publish must run before the tag');
    assert.ok(
      pushIndices.every((index) => publishIndex < index),
      'publish must run before both pushes',
    );
  });

  it('publish fails: NOTHING is committed, tagged, or pushed, and the thrown message tells the reader the tree carries the bump', async () => {
    const { repoRoot, packageDir, packageJsonPath } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
      if (args.includes('publish')) {
        throw new Error('[E404] 404 Not Found - PUT https://registry.npmjs.org/...');
      }
    };

    await assert.rejects(
      releasePackage({
        repoRoot,
        slug: 'core-front',
        packageDir,
        run,
        askBumpType: async () => 'patch',
        probeAuth: alwaysAuthenticated(),
      }),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.match(error.message, /bump/i, 'must tell the reader the tree carries the bump');
        const escapedPackageDir = packageDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        assert.match(
          error.message,
          new RegExp(`git checkout -- ${escapedPackageDir}`),
          'must name the concrete restore command',
        );
        assert.match(
          error.message,
          new RegExp(`git clean -fd ${escapedPackageDir}`),
          'must also name the companion `git clean -fd` — `checkout` alone only restores TRACKED ' +
            'files, leaving a newly-created untracked file (e.g. a fresh docs/<command>.md from ' +
            'prepack) behind to abort the next release (finding G6)',
        );
        assert.match(error.message, /registro/i, 'must tell the reader to check the registry first');
        return true;
      },
    );

    assert.ok(
      !calls.some((call) => call.command === 'git' && call.args.includes('commit')),
      'no commit must have been made after a failed publish',
    );
    assert.ok(
      !calls.some((call) => call.command === 'git' && call.args.includes('tag')),
      'no tag must have been created after a failed publish',
    );
    assert.ok(
      !calls.some((call) => call.command === 'git' && call.args.includes('push')),
      'nothing must have been pushed after a failed publish',
    );
    // Finding G4: `runCommand` is a spy that executes nothing, so an implementer could "restore"
    // the tree by adding `runCommand('git', ['checkout', '--', packageDir], repoRoot)` inside the
    // catch and this test would stay green on every OTHER assertion — checkout/restore/clean are
    // none of 'commit', 'tag', or 'push'. This assertion is the one that would catch it, and the
    // file-content assertion below stays honest only because it is paired with this one.
    assert.ok(
      !calls.some(
        (call) =>
          call.command === 'git' &&
          (call.args.includes('checkout') || call.args.includes('restore') || call.args.includes('clean')),
      ),
      'no restore command (checkout/restore/clean) must have been run automatically — the bump is left for the human to handle, never auto-discarded',
    );

    // The bump IS expected to survive — that is the point of this ordering (see finding A: never
    // auto-restore, a publish can be accepted by the registry and still report failure).
    const pkgAfter = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as { version?: string };
    assert.equal(
      pkgAfter.version,
      '2.0.1',
      'the version bump must survive a failed publish — it is not safe to auto-discard',
    );
  });

  // ── G1: the tag-collision preflight, restored ──────────────────────────────

  it('an existing git tag aborts the release before anything is built, tested, bumped, published, committed or tagged', async () => {
    // The severe regression this guards against: after the reorder, `git tag` runs AFTER
    // `pnpm publish`. Without this preflight, a colliding tag would abort the release with the
    // version already live on the registry and no way back — worse than the pre-reorder order,
    // where the tag collision aborted while everything was still reversible.
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });
    // Pre-create the tag this release would produce: patch bump 2.0.0 -> 2.0.1 -> core-front-v2.0.1.
    execFileSync('git', ['tag', 'core-front-v2.0.1'], { cwd: repoRoot });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await assert.rejects(
      releasePackage({
        repoRoot,
        slug: 'core-front',
        packageDir,
        run,
        askBumpType: async () => 'patch',
        probeAuth: alwaysAuthenticated(),
      }),
      /core-front-v2\.0\.1/,
    );

    assert.deepEqual(
      calls,
      [],
      'a colliding tag must abort before anything is built, tested, bumped, published, committed, tagged, or pushed',
    );
  });

  it('assertTagIsFree treats a non-existent tag as the success path — a free tag never throws', () => {
    const { repoRoot } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
    });

    assert.doesNotThrow(() => assertTagIsFree(repoRoot, 'core-front-v9.9.9-definitely-unused'));
  });

  // ── G2: a failure AFTER a successful publish must say so explicitly ────────

  it('a failing git commit after a successful publish says the publish already completed and not to re-bump — never the raw git error', async () => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
      if (command === 'git' && args.includes('commit')) {
        throw new Error('fatal: unable to write new_index file');
      }
    };

    await assert.rejects(
      releasePackage({
        repoRoot,
        slug: 'core-front',
        packageDir,
        run,
        askBumpType: async () => 'patch',
        probeAuth: alwaysAuthenticated(),
      }),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.match(
          error.message,
          /@aurorajs\.dev\/core-front@2\.0\.1/,
          'must name the exact package@version that is now live',
        );
        assert.match(error.message, /ya se completó|already (completed|published)/i, 'must state plainly that the publish already succeeded');
        assert.match(error.message, /no.*bumpe|do not re-?bump/i, 'must tell the reader not to re-bump on retry');
        // The raw reason MAY still appear, labeled ("Motivo original: ..."), same as
        // `publishFailureMessage` — that is deliberate, for debuggability. What must NOT happen is
        // the raw error propagating UNWRAPPED (message !== reason alone); the three assertions
        // above already pin the wrapping — none of them would pass against the bare
        // "fatal: unable to write new_index file" text a missing try/catch would let through.
        assert.notEqual(
          error.message,
          'fatal: unable to write new_index file',
          'the guard must not simply re-throw the raw error unwrapped',
        );
        return true;
      },
    );

    // The publish itself must have run exactly once — this failure is downstream of it, not a
    // reason to retry the publish.
    assert.equal(
      calls.filter((call) => call.args.includes('publish')).length,
      1,
      'publish must have run exactly once before the git failure',
    );
  });

  it('does not run prepack for a package that declares none (core-back/core-front)', async () => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth: alwaysAuthenticated(),
    });

    assert.ok(!calls.some((call) => call.args.includes('prepack')), 'expected no prepack invocation');
  });

  it('cancelling the bump prompt runs nothing at all — no build, no publish, no git write', async () => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'cancel',
      probeAuth: alwaysAuthenticated(),
    });

    assert.deepEqual(calls, []);
  });

  it('refuses to release a private package before ever asking for a bump type or probing the registry', async () => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: 'aurora-front',
      version: '0.0.0',
      private: true,
    });

    let askedForBump = false;
    let probeCalled = false;

    await assert.rejects(
      releasePackage({
        repoRoot,
        slug: 'front',
        packageDir,
        run: () => {},
        askBumpType: async () => {
          askedForBump = true;
          return 'patch';
        },
        probeAuth: (): RegistryProbeResult => {
          probeCalled = true;
          return { username: 'test-user', diagnostic: null };
        },
      }),
      /private/i,
    );

    assert.equal(askedForBump, false, 'a private package must be rejected before prompting');
    assert.equal(probeCalled, false, 'a private package must be rejected before the registry is ever probed');
  });

  it('a dirty working tree is rejected before the registry is ever probed', async () => {
    // Pins the guard's position: `ensureRegistryAuth` moving above `assertCleanWorkingTree` would
    // push a user with uncommitted changes through an interactive browser login before ever being
    // told to commit first.
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });
    fs.writeFileSync(path.join(repoRoot, 'untracked.txt'), 'dirty\n', 'utf8');

    let probeCalled = false;
    const probeAuth = (): RegistryProbeResult => {
      probeCalled = true;
      return { username: 'carlos', diagnostic: null };
    };

    await assert.rejects(
      releasePackage({
        repoRoot,
        slug: 'core-front',
        packageDir,
        run: () => {},
        askBumpType: async () => 'patch',
        probeAuth,
      }),
      /uncommitted changes/i,
    );

    assert.equal(
      probeCalled,
      false,
      'the registry must never be probed before the working tree is confirmed clean',
    );
  });

  // ── registry auth pre-flight (chore/release-auth-preflight) ─────────────────

  it('a valid registry session skips `npm login` and the release proceeds normally', async () => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth: alwaysAuthenticated('carlos'),
    });

    assert.ok(
      !calls.some((call) => call.command === 'npm' && call.args.includes('login')),
      'npm login must never run when the session already probes as valid',
    );
    assert.ok(
      calls.some((call) => call.args.includes('publish')),
      'the release must still reach publish',
    );
  });

  it('no session, then `npm login` establishes one: login runs exactly once and the release still proceeds', async () => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };
    let probeCallCount = 0;
    const probeAuth = (): RegistryProbeResult => {
      probeCallCount += 1;
      return probeCallCount === 1
        ? { username: null, diagnostic: null }
        : { username: 'carlos', diagnostic: null };
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth,
    });

    const loginCalls = calls.filter((call) => call.command === 'npm' && call.args.includes('login'));
    assert.equal(loginCalls.length, 1, 'npm login must run exactly once');
    assert.ok(
      calls.some((call) => call.args.includes('publish')),
      'the release must proceed once the login establishes a session',
    );
  });

  it('no session, and `npm login` never establishes one: releasePackage throws and NOTHING was built, bumped, committed, tagged or published', async () => {
    const { repoRoot, packageDir, packageJsonPath } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const run = (command: string, args: string[], cwd: string): void => {
      calls.push({ command, args, cwd });
    };
    const probeAuth = (): RegistryProbeResult => ({ username: null, diagnostic: null });

    await assert.rejects(
      releasePackage({
        repoRoot,
        slug: 'core-front',
        packageDir,
        run,
        askBumpType: async () => {
          throw new Error('askBumpType must never run when auth cannot be established');
        },
        probeAuth,
      }),
      /npm login/i,
    );

    assert.ok(!calls.some((call) => call.args.includes('build')), 'build must not have run');
    assert.ok(!calls.some((call) => call.args.includes('test')), 'test must not have run');
    assert.ok(
      !calls.some((call) => call.command === 'git' && call.args.includes('commit')),
      'no commit must have been made',
    );
    assert.ok(
      !calls.some((call) => call.command === 'git' && call.args.includes('tag')),
      'no tag must have been created',
    );
    assert.ok(!calls.some((call) => call.args.includes('publish')), 'publish must not have run');
    assert.ok(!calls.some((call) => call.command === 'git' && call.args.includes('push')), 'nothing must have been pushed');

    const pkgAfter = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as { version?: string };
    assert.equal(pkgAfter.version, '2.0.0', 'package.json version must be left untouched');
  });

  it('probes the registry session with `packageDir`, never `repoRoot`', async () => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/core-front',
      version: '2.0.0',
      publishConfig: { access: 'public', directory: 'dist' },
    });

    const run = (): void => {};
    const probeCwds: string[] = [];
    const probeAuth = (cwd: string): RegistryProbeResult => {
      probeCwds.push(cwd);
      return { username: 'carlos', diagnostic: null };
    };

    await releasePackage({
      repoRoot,
      slug: 'core-front',
      packageDir,
      run,
      askBumpType: async () => 'patch',
      probeAuth,
    });

    assert.notEqual(packageDir, repoRoot, 'fixture sanity check: the two paths must differ');
    assert.ok(probeCwds.length > 0, 'expected at least one probe call');
    assert.ok(
      probeCwds.every((cwd) => cwd === packageDir),
      `probe must always run against packageDir, got: ${JSON.stringify(probeCwds)}`,
    );
  });
});

// ── releasePackage — framework solutions (design.md D5) ───────────────────────

describe('releasePackage — framework solutions', () => {
  const REPOSITORY = 'git@example.com:org/solution.git';

  const setup = (): {
    repoRoot: string;
    packageDir: string;
    calls: Array<{ command: string; args: string[]; cwd: string }>;
    publishedInto: string[];
    release: (overrides?: { run?: RunFn }) => Promise<void>;
  } => {
    const { repoRoot, packageDir } = makeCleanRepoWithPackage({
      name: '@aurorajs.dev/catalyst-cli',
      version: '2.0.0',
      publishConfig: { access: 'public' },
    });
    const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
    const publishedInto: string[] = [];
    const baseRun: RunFn = (command, args, cwd) => {
      calls.push({ command, args, cwd });
    };
    const release = (overrides: { run?: RunFn } = {}): Promise<void> =>
      releasePackage({
        repoRoot,
        slug: 'core-front',
        packageDir,
        run: overrides.run ?? baseRun,
        askBumpType: async () => 'patch',
        probeAuth: alwaysAuthenticated(),
        frameworkSolutions: [
          {
            name: 'demo-solution',
            repository: REPOSITORY,
            publish: async (solutionRoot) => {
              publishedInto.push(solutionRoot);
              fs.writeFileSync(path.join(solutionRoot, 'package.yaml'), 'name: demo-solution\n', 'utf8');
            },
          },
        ],
      });

    return { repoRoot, packageDir, calls, publishedInto, release };
  };

  it('after the npm publish, clones the repository, publishes into the clone, commits, tags and pushes', async () => {
    const { calls, publishedInto, release } = setup();

    await release();

    const cloneIndex = calls.findIndex((call) => call.command === 'git' && call.args[0] === 'clone');
    const publishIndex = calls.findIndex((call) => call.args.includes('publish'));
    assert.ok(cloneIndex > publishIndex && publishIndex >= 0, 'the clone must come after the npm publish');
    const clone = calls[cloneIndex];
    assert.equal(clone?.args[1], REPOSITORY);
    const cloneDir = clone?.args[2] as string;
    assert.deepEqual(publishedInto, [cloneDir], 'the solution tree must be written into the clone');

    const inClone = calls.slice(cloneIndex + 1).filter((call) => call.cwd === cloneDir);
    assert.deepEqual(
      inClone.map((call) => call.args),
      [
        ['add', '--all'],
        ['commit', '--allow-empty', '-m', 'chore(release): 2.0.1'],
        ['tag', '2.0.1'],
        ['push'],
        ['push', 'origin', '2.0.1'],
      ],
    );
  });

  it('replaces the clone content: files of the previous release are gone, `.git` stays', async () => {
    const { calls, release } = setup();
    let leftovers: string[] = [];
    const run: RunFn = (command, args, cwd) => {
      calls.push({ command, args, cwd });
      if (command === 'git' && args[0] === 'clone') {
        const dir = args[2] as string;
        fs.mkdirSync(path.join(dir, '.git'), { recursive: true });
        fs.writeFileSync(path.join(dir, 'stale.txt'), 'old', 'utf8');
      }
      if (command === 'git' && args[0] === 'add') {
        leftovers = fs.readdirSync(cwd).sort();
      }
    };

    await release({ run });

    assert.deepEqual(leftovers, ['.git', 'package.yaml']);
  });

  it('does nothing for solutions when the npm publish fails', async () => {
    const { calls, publishedInto, release } = setup();
    const run: RunFn = (command, args, cwd) => {
      calls.push({ command, args, cwd });
      if (args.includes('publish')) throw new Error('E403 forbidden');
    };

    await assert.rejects(release({ run }));

    assert.deepEqual(publishedInto, []);
    assert.ok(!calls.some((call) => call.args[0] === 'clone'), 'no clone may happen');
  });

  it('a failed push keeps the clone and names the live version, the repository and the commands to finish by hand', async () => {
    const { repoRoot, calls, release } = setup();
    const run: RunFn = (command, args, cwd) => {
      calls.push({ command, args, cwd });
      // Only the solution's push fails; the catalyst push (cwd = repoRoot) must succeed.
      if (cwd !== repoRoot && command === 'git' && args[0] === 'push' && args[1] === 'origin') {
        throw new Error('remote: permission denied');
      }
    };

    await assert.rejects(release({ run }), (error: unknown) => {
      assert.ok(error instanceof Error);
      const cloneDir = calls.find((call) => call.args[0] === 'clone')?.args[2] as string;
      assert.ok(fs.existsSync(cloneDir), 'the clone directory must be kept');
      assert.match(error.message, /@aurorajs\.dev\/catalyst-cli@2\.0\.1/);
      assert.ok(error.message.includes(REPOSITORY));
      assert.ok(error.message.includes(cloneDir));
      assert.ok(error.message.includes('git push origin 2.0.1'));
      assert.ok(error.message.includes('permission denied'));
      return true;
    });
  });

  it('removes the clone directory after a successful release', async () => {
    const { calls, release } = setup();

    await release();

    const cloneDir = calls.find((call) => call.args[0] === 'clone')?.args[2] as string;
    assert.ok(!fs.existsSync(cloneDir));
  });
});

describe('release-helpers module graph', () => {
  it('has no static import from packages/cli (its dependencies are not installed at the root)', () => {
    const source = fs.readFileSync(path.join(import.meta.dirname, 'release-helpers.ts'), 'utf8');

    assert.doesNotMatch(source, /^import\s[^;]*from\s+['"][^'"]*packages\/cli\//m);
  });
});

describe('frameworkSolutionManifests', () => {
  const repoRoot = path.resolve(import.meta.dirname, '..');

  it('lists exactly the framework solutions of the real blueprint/packages manifests', async () => {
    assert.deepEqual(await frameworkSolutionManifests(repoRoot), [
      { name: 'business-partner-portal', repository: 'git@github.com:aurorajs-ai/business-partner-portal.git' },
    ]);
  });

  it('lists no framework package', async () => {
    const names = (await frameworkSolutionManifests(repoRoot)).map((solution) => solution.name);

    assert.ok(!names.includes('identity'));
    assert.ok(!names.includes('tools'));
  });
});
