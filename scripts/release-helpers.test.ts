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
 * build → test → bump → commit → tag → publish → push sequence.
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
  ensureRegistryAuth,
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

  it('passes --no-git-checks, because this sequence commits+tags before publishing and pushes after', async () => {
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
      "publish must pass --no-git-checks — this sequence publishes BEFORE pushing, so pnpm's " +
        '"no unpushed commits" check can never be satisfied by construction, and this repo ' +
        "releases from feature branches, so pnpm's branch check would also reject a normal " +
        'release; assertCleanWorkingTree() above already covers the one check (clean tree) that ' +
        'is redundant rather than incompatible',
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

  it('runs the package prepack script (if declared) before staging and committing, so its regenerated files land in the same commit', async () => {
    // packages/cli's prepack (`oclif readme --multi`) rewrites tracked README.md/docs/*. Run only
    // AFTER the tag exists (left to pnpm publish's automatic lifecycle), the rewrite would dirty
    // the tree post-tag and abort the NEXT release's assertCleanWorkingTree(). Simulated here with
    // a fixture `prepack` script — the spy never actually runs a shell, only records the call.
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
    const commitIndex = calls.findIndex((call) => call.args.includes('commit'));

    assert.ok(prepackIndex !== -1, 'expected a prepack invocation');
    assert.equal(calls[prepackIndex]?.cwd, packageDir, 'prepack must run from the package directory');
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
