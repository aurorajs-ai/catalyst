/**
 * TDD spec for `scripts/check-peer-singleton.ts`.
 *
 * Runner: `node --import tsx --test scripts/check-peer-singleton.test.ts`
 * (executed from the repo root; tsx is a root devDependency)
 *
 * Three layers:
 *
 *   1. The pure classification/reporting core, exercised on fabricated inputs.
 *   2. Package discovery (`publishablePackages`) — the mechanism that lets the check iterate every
 *      publishable workspace package instead of a single hardcoded one (design.md D5).
 *   3. The REAL tree, once per publishable package — the assertion that actually guards the
 *      change. If a future dependency edit reintroduces a second physical copy of a peer either
 *      package declares, this file goes red.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';
import {
  checkPeerSingleton,
  checkPeerSingletonForPackage,
  classifyResolution,
  declaredPeers,
  duplicatedPeers,
  formatReport,
  hasAnyDuplicatedPeer,
  publishablePackages,
  resolutionSides,
  resolveFrom,
  unresolvablePeers,
  type PackagePeerReport,
  type PeerResolution,
} from './check-peer-singleton.js';

const repoRoot = path.resolve(import.meta.dirname, '..');

/** Builds a fabricated result row, so the pure functions can be driven without touching disk. */
const row = (
  peer: string,
  fromConsumer: string | null,
  fromPackage: string | null,
  consumer = 'backend',
): PeerResolution => ({
  peer,
  consumer,
  status: classifyResolution(fromConsumer, fromPackage),
  fromConsumer,
  fromPackage,
});

// ── classifyResolution ────────────────────────────────────────────────────────

describe('classifyResolution', () => {
  it('SHARED when both sides resolve to the same absolute path', () => {
    assert.equal(classifyResolution('/store/pg/index.js', '/store/pg/index.js'), 'SHARED');
  });

  it('DUPLICATED when both sides resolve to different paths', () => {
    assert.equal(
      classifyResolution('/store/pg@8.20.0/index.js', '/store/pg@8.22.0/index.js'),
      'DUPLICATED',
    );
  });

  it('DUPLICATED even when the two paths differ only by pnpm peer hash (same version)', () => {
    // The drizzle-orm case: identical version, forked by the peers baked into the store key.
    assert.equal(
      classifyResolution('/store/drizzle-orm@1.0.0_pg@8.20.0/i.cjs', '/store/drizzle-orm@1.0.0_pg@8.22.0/i.cjs'),
      'DUPLICATED',
    );
  });

  it('NOT-RESOLVABLE-FROM-CONSUMER when the consumer side does not resolve', () => {
    assert.equal(
      classifyResolution(null, '/store/lodash/index.js'),
      'NOT-RESOLVABLE-FROM-CONSUMER',
    );
  });

  it('NOT-RESOLVABLE-FROM-CONSUMER when neither side resolves (nothing to duplicate)', () => {
    assert.equal(classifyResolution(null, null), 'NOT-RESOLVABLE-FROM-CONSUMER');
  });
});

// ── duplicatedPeers / unresolvablePeers ───────────────────────────────────────

describe('duplicatedPeers — the only failing class', () => {
  it('selects only the DUPLICATED rows', () => {
    const results = [
      row('pg', '/store/pg/i.js', '/store/pg/i.js'),
      row('drizzle-orm', '/store/d@a/i.cjs', '/store/d@b/i.cjs'),
      row('lodash', null, '/store/lodash/i.js'),
    ];

    assert.deepEqual(
      duplicatedPeers(results).map((result) => result.peer),
      ['drizzle-orm'],
    );
  });

  it('does NOT treat a not-resolvable peer as a failure', () => {
    // The five undeclared peers (exif-reader, lodash, sharp, uuid, uuid-validate) are a
    // pre-existing, separately tracked gap. Failing on them would make this check red for a
    // reason it is not measuring.
    const results = [
      row('lodash', null, '/store/lodash/i.js'),
      row('sharp', null, '/store/sharp/i.js'),
    ];

    assert.equal(duplicatedPeers(results).length, 0);
    assert.equal(unresolvablePeers(results).length, 2);
  });
});

// ── formatReport ──────────────────────────────────────────────────────────────

describe('formatReport', () => {
  it('reports the three classes distinctly in the summary line', () => {
    const report = formatReport(
      [
        row('pg', '/store/pg/i.js', '/store/pg/i.js'),
        row('drizzle-orm', '/store/d@a/i.cjs', '/store/d@b/i.cjs'),
        row('lodash', null, '/store/lodash/i.js'),
      ],
      repoRoot,
    );

    assert.match(report, /SHARED: 1 · DUPLICATED: 1 · NOT-RESOLVABLE-FROM-CONSUMER: 1/);
  });

  it('prints both resolved paths for a duplicated peer, so the fork is diagnosable', () => {
    const report = formatReport([row('pg', '/store/pg@8.20.0/i.js', '/store/pg@8.22.0/i.js')], repoRoot);

    assert.match(report, /8\.20\.0/);
    assert.match(report, /8\.22\.0/);
  });

  it('names the not-resolvable peers and calls them pre-existing and separately tracked', () => {
    const report = formatReport([row('lodash', null, '/store/lodash/i.js')], repoRoot);

    assert.match(report, /lodash/);
    assert.match(report, /PRE-EXISTING/);
    assert.match(report, /do NOT fail this check/);
  });

  it('does NOT emit the failure banner when nothing is duplicated', () => {
    const report = formatReport(
      [row('pg', '/store/pg/i.js', '/store/pg/i.js'), row('lodash', null, '/store/lodash/i.js')],
      repoRoot,
    );

    assert.doesNotMatch(report, /^FAIL/m);
  });

  it('emits a failure banner naming the usual cause when something is duplicated', () => {
    const report = formatReport([row('pg', '/store/a/i.js', '/store/b/i.js')], repoRoot);

    assert.match(report, /^FAIL/m);
    assert.match(report, /peer hash|version-range skew/i);
  });
});

// ── publishablePackages — the discovery generalized from a single hardcoded package ───────────

describe('publishablePackages', () => {
  it('discovers both core-back and core-front from packages/*/package.json', () => {
    const slugs = publishablePackages(repoRoot).map((pkg) => pkg.slug);

    assert.ok(slugs.includes('core-back'));
    assert.ok(slugs.includes('core-front'));
  });

  it('returns the list sorted, so iteration order is stable across runs', () => {
    const slugs = publishablePackages(repoRoot).map((pkg) => pkg.slug);

    assert.deepEqual(slugs, [...slugs].sort());
  });

  it('excludes a private package sitting under packages/', () => {
    const fakeRepoRoot = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'fake-repo-'));
    const privateDir = path.join(fakeRepoRoot, 'packages', 'internal-tool');
    fs.mkdirSync(privateDir, { recursive: true });
    fs.writeFileSync(
      path.join(privateDir, 'package.json'),
      JSON.stringify({ name: 'internal-tool', version: '0.0.0', private: true }),
    );

    const slugs = publishablePackages(fakeRepoRoot).map((pkg) => pkg.slug);

    assert.deepEqual(slugs, []);
  });

  it('excludes a publishable package that declares no peerDependencies', () => {
    // packages/cli in the real tree is exactly this case: publishable, but nothing here depends
    // on it, so it has no peers to check. Reproduced with a fixture rather than only asserting
    // against the real tree, so this test still means something if packages/cli ever gains peers.
    const fakeRepoRoot = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'fake-repo-'));
    const noPeersDir = path.join(fakeRepoRoot, 'packages', 'no-peers-tool');
    fs.mkdirSync(noPeersDir, { recursive: true });
    fs.writeFileSync(
      path.join(noPeersDir, 'package.json'),
      JSON.stringify({ name: 'no-peers-tool', version: '0.0.0' }),
    );

    const slugs = publishablePackages(fakeRepoRoot).map((pkg) => pkg.slug);

    assert.deepEqual(slugs, []);
  });
});

// ── declaredPeers / resolveFrom (filesystem-backed, real tree) ────────────────

describe('declaredPeers', () => {
  it('reads the peer list from packages/core-back/package.json', () => {
    const peers = declaredPeers(repoRoot, 'core-back');

    assert.ok(peers.length > 0, 'core-back must declare at least one peer');
    assert.ok(peers.includes('@nestjs/common'), '@nestjs/common is the canonical shared peer');
    assert.ok(peers.includes('drizzle-orm'), 'drizzle-orm is the peer whose identity matters most');
  });

  it('reads @angular/core among core-front peers — declared and checked, not silently skipped', () => {
    // Before this change core-front used @angular/core (enum-order.pipe.ts) but never declared it
    // as a peer, so the singleton check had nothing to resolve it against.
    const peers = declaredPeers(repoRoot, 'core-front');

    assert.ok(peers.includes('@angular/core'));
    assert.ok(peers.includes('@angular/common'));
  });

  it('returns the list sorted, so the report is stable across runs', () => {
    const peers = declaredPeers(repoRoot, 'core-back');

    assert.deepEqual(peers, [...peers].sort());
  });
});

describe('resolveFrom', () => {
  it('returns null for a specifier that does not exist', () => {
    const [{ consumerDir }] = resolutionSides(repoRoot, 'core-back');

    assert.equal(resolveFrom('this-package-does-not-exist-xyz', consumerDir), null);
  });

  it('returns an absolute realpath for a specifier that does exist', () => {
    const [{ consumerDir }] = resolutionSides(repoRoot, 'core-back');
    const resolved = resolveFrom('@nestjs/common', consumerDir);

    assert.ok(resolved !== null, '@nestjs/common must resolve from backend/src');
    assert.ok(path.isAbsolute(resolved), 'the resolved path must be absolute');
  });
});

// ── The real-tree guard, per package — this is the regression that matters ────────────────────

/**
 * The defining property of the consolidation, generalized: every dependency a publishable
 * workspace package declares as a peer AND its consumer can resolve must be ONE physical file.
 *
 * Two copies is not cosmetic — it produces two runtime CLASSES. That is what broke `nest start`
 * (`TS2345` on `ConfigService`'s private `internalConfig`) and NestJS DI in e2e before the
 * core-back consolidation, and what a `pg` range skew silently reintroduced afterwards.
 */
describe('the real dependency tree — core-back', () => {
  it('resolves every resolvable core-back peer to exactly one physical file', () => {
    const results = checkPeerSingletonForPackage(repoRoot, 'core-back');
    const duplicated = duplicatedPeers(results);

    assert.deepEqual(
      duplicated.map((result) => result.peer),
      [],
      `Peers resolving to two physical copies:\n${formatReport(results, repoRoot)}`,
    );
  });

  it('still reports the five undeclared peers as a known gap rather than failing on them', () => {
    // Guards the CLASSIFICATION, not the gap: if someone later declares them in the backend this
    // list shrinks, which is fine — what must not happen is them silently becoming DUPLICATED.
    const results = checkPeerSingletonForPackage(repoRoot, 'core-back');
    const unresolvable = unresolvablePeers(results).map((result) => result.peer);

    for (const peer of unresolvable) {
      assert.ok(
        ['exif-reader', 'lodash', 'sharp', 'uuid', 'uuid-validate'].includes(peer),
        `Unexpected peer unresolvable from the backend: "${peer}". ` +
          `The known, separately tracked set is exif-reader/lodash/sharp/uuid/uuid-validate.`,
      );
    }
  });

  it('resolves @nestjs/common — the peer whose duplication broke DI — from both sides identically', () => {
    const [{ consumerDir, packageDir }] = resolutionSides(repoRoot, 'core-back');

    assert.equal(resolveFrom('@nestjs/common', consumerDir), resolveFrom('@nestjs/common', packageDir));
  });
});

describe('the real dependency tree — core-front', () => {
  it('resolves every declared core-front peer to exactly one physical file, including @angular/core', () => {
    const results = checkPeerSingletonForPackage(repoRoot, 'core-front');
    const duplicated = duplicatedPeers(results);

    assert.deepEqual(
      duplicated.map((result) => result.peer),
      [],
      `Peers resolving to two physical copies:\n${formatReport(results, repoRoot)}`,
    );

    const angularCore = results.find((result) => result.peer === '@angular/core');
    assert.ok(angularCore, '@angular/core must be among the checked peers, not silently skipped');
    assert.equal(angularCore.status, 'SHARED');
  });

  it('has no unresolvable peer — frontend declares @angular/common, @angular/compiler and @angular/core outright', () => {
    const results = checkPeerSingletonForPackage(repoRoot, 'core-front');

    assert.deepEqual(unresolvablePeers(results), []);
  });
});

describe('the real dependency tree — core-front has two consumers', () => {
  it('checks core-front from frontend and from mobile', () => {
    const consumers = resolutionSides(repoRoot, 'core-front').map((sides) => sides.consumer);

    assert.deepEqual(consumers, ['frontend', 'mobile']);
  });

  it('keeps core-back to its one consumer', () => {
    const consumers = resolutionSides(repoRoot, 'core-back').map((sides) => sides.consumer);

    assert.deepEqual(consumers, ['backend']);
  });

  it('resolves @angular/core to one physical file from each consumer', () => {
    const results = checkPeerSingletonForPackage(repoRoot, 'core-front');

    for (const consumer of ['frontend', 'mobile']) {
      const angularCore = results.find(
        (result) => result.peer === '@angular/core' && result.consumer === consumer,
      );

      assert.ok(angularCore, `@angular/core must be checked from ${consumer}`);
      assert.equal(angularCore.status, 'SHARED', `@angular/core forks in ${consumer}`);
    }
  });
});

describe('a fork that only one consumer has', () => {
  /** A throwaway repository where `frontend` shares the package's copy of `peer-lib` and `mobile`
   * carries its own — the fork `mobile` would introduce by declaring a skewed range. */
  const buildForkedRepo = (): string => {
    const fakeRepoRoot = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'fork-repo-'));
    const write = (relative: string, content: string): void => {
      const target = path.join(fakeRepoRoot, relative);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    };
    const libManifest = JSON.stringify({ name: 'peer-lib', version: '1.0.0' });

    write(
      'packages/core-front/package.json',
      JSON.stringify({ name: 'core-front', peerDependencies: { 'peer-lib': '>=1.0.0' } }),
    );
    fs.mkdirSync(path.join(fakeRepoRoot, 'packages', 'core-front', 'dist'), { recursive: true });
    write('packages/core-front/node_modules/peer-lib/package.json', libManifest);
    fs.mkdirSync(path.join(fakeRepoRoot, 'frontend', 'src'), { recursive: true });
    fs.mkdirSync(path.join(fakeRepoRoot, 'frontend', 'node_modules'), { recursive: true });
    fs.symlinkSync(
      path.join(fakeRepoRoot, 'packages', 'core-front', 'node_modules', 'peer-lib'),
      path.join(fakeRepoRoot, 'frontend', 'node_modules', 'peer-lib'),
    );
    fs.mkdirSync(path.join(fakeRepoRoot, 'mobile', 'src'), { recursive: true });
    write('mobile/node_modules/peer-lib/package.json', libManifest);

    return fakeRepoRoot;
  };

  it('is DUPLICATED for mobile and SHARED for frontend', () => {
    const results = checkPeerSingletonForPackage(buildForkedRepo(), 'core-front');

    assert.deepEqual(
      results.map((result) => `${result.consumer} ${result.status}`),
      ['frontend SHARED', 'mobile DUPLICATED'],
    );
  });

  it('fails the aggregate verdict and names the peer and the consumer', () => {
    const fakeRepoRoot = buildForkedRepo();
    const results = checkPeerSingletonForPackage(fakeRepoRoot, 'core-front');
    const report = formatReport(results, fakeRepoRoot);

    assert.equal(hasAnyDuplicatedPeer([{ slug: 'core-front', results }]), true);
    assert.match(report, /\[DUPLICATED] peer-lib \(mobile\)/);
    assert.match(report, /^FAIL.*peer-lib \(mobile\)/m);
  });
});

// ── checkPeerSingleton — aggregates every publishable package ─────────────────────────────────

describe('checkPeerSingleton — aggregated across every publishable package', () => {
  it('reports one entry per publishable package, keyed by slug', () => {
    const reports = checkPeerSingleton(repoRoot);
    const slugs = reports.map((report) => report.slug);

    assert.ok(slugs.includes('core-back'));
    assert.ok(slugs.includes('core-front'));
  });

  it('excludes packages/cli — it declares no peerDependencies, so it is not a check candidate', () => {
    // packages/cli is publishable (private !== true) and still physically sits under packages/
    // even though it is no longer a pnpm workspace member, but nothing in the workspace depends on
    // it — it is run by a person, not imported. Without this filter the check would crash on it (no
    // CONSUMER_DIR_BY_SLUG mapping exists, nor should one — there is no consumer to map).
    const reports = checkPeerSingleton(repoRoot);

    assert.ok(!reports.map((report) => report.slug).includes('cli'));
  });

  it('the real tree has no duplicated peer in any publishable package', () => {
    const reports = checkPeerSingleton(repoRoot);
    const anyDuplicated = reports.flatMap((report) => duplicatedPeers(report.results));

    assert.deepEqual(anyDuplicated, []);
  });
});

// ── hasAnyDuplicatedPeer — the aggregation the CLI's exit code is decided from ────────────────

describe('hasAnyDuplicatedPeer — fabricated multi-package reports, not the real tree', () => {
  it('is false when every package is clean', () => {
    const reports: PackagePeerReport[] = [
      { slug: 'core-back', results: [row('pg', '/store/pg/i.js', '/store/pg/i.js')] },
      { slug: 'core-front', results: [row('@angular/core', '/store/ng/i.js', '/store/ng/i.js')] },
    ];

    assert.equal(hasAnyDuplicatedPeer(reports), false);
  });

  it('is true when the DUPLICATED peer sits in the FIRST package checked', () => {
    const reports: PackagePeerReport[] = [
      { slug: 'core-back', results: [row('pg', '/store/a/i.js', '/store/b/i.js')] },
      { slug: 'core-front', results: [row('@angular/core', '/store/ng/i.js', '/store/ng/i.js')] },
    ];

    assert.equal(hasAnyDuplicatedPeer(reports), true);
  });

  it('is true when the DUPLICATED peer sits in a LATER package, not only the first one checked', () => {
    // This is the case a check that short-circuits on `reports[0]` (or only reports the first
    // package's verdict) would miss — the real bug this test would have caught.
    const reports: PackagePeerReport[] = [
      { slug: 'core-back', results: [row('pg', '/store/pg/i.js', '/store/pg/i.js')] },
      {
        slug: 'core-front',
        results: [row('@angular/core', '/store/a/i.js', '/store/b/i.js')],
      },
      { slug: 'zzz-later-package', results: [row('lodash', null, '/store/lodash/i.js')] },
    ];

    assert.equal(hasAnyDuplicatedPeer(reports), true);
  });
});

// ── Launcher invariance — the check must measure the tree, not how it was started ─────────────

/**
 * `npx tsx` exports `NODE_PATH=<repo>/node_modules/.pnpm/node_modules`, pnpm's global last-resort
 * fallback, in which every package in the store is reachable from anywhere. The first
 * implementation resolved with `createRequire().resolve`, which honours NODE_PATH, so the same
 * tree measured `20 SHARED · 0 NOT-RESOLVABLE` under `npx tsx` and `15 · 5` under
 * `node --import tsx`. The wrong one was the number written into this change's defining
 * requirement.
 *
 * The classification must therefore be identical whether NODE_PATH is set or not. Spawning a real
 * child process is the only honest way to assert it: NODE_PATH is read once at interpreter
 * startup, so mutating `process.env` inside this test would prove nothing.
 */
describe('launcher invariance', () => {
  const peerAndStatus = (results: PeerResolution[]): string[] =>
    results.map((result) => `${result.peer} ${result.consumer} ${result.status}`);

  /** Parses the report's `  [STATUS] peer` rows back into `peer STATUS` strings. */
  const parseReport = (report: string): string[] =>
    [...report.matchAll(/^ {2}\[([A-Z-]+)] (\S+) \((\S+)\)$/gm)].map(
      (match) => `${match[2]} ${match[3]} ${match[1]}`,
    );

  /**
   * Runs the real check in a CHILD process whose `NODE_PATH` we control exactly.
   *
   * Both sides of the comparison are spawned rather than measured in-process, because this
   * process's environment is not ours to trust: `pnpm run` exports `NODE_PATH` on GitHub Actions
   * (its pnpm setup puts the store on it). An in-process baseline would then be poisoned exactly
   * like the comparison, `deepEqual` would pass, and the regression this test exists to catch —
   * resolution going back to something that honours `NODE_PATH` — would walk straight through.
   */
  const classifyInChild = (nodePath: string | undefined): string[] => {
    const { NODE_PATH: _inherited, ...cleanEnv } = process.env;
    let report: string;

    try {
      report = execFileSync(
        process.execPath,
        ['--import', 'tsx', path.join(repoRoot, 'scripts', 'check-peer-singleton.ts')],
        {
          cwd: repoRoot,
          encoding: 'utf8',
          env: nodePath === undefined ? cleanEnv : { ...cleanEnv, NODE_PATH: nodePath },
        },
      );
    } catch (error) {
      // A DUPLICATED peer exits the script non-zero; its report is still on stdout, and comparing
      // it is exactly what this test is for.
      report = String((error as { stdout?: Buffer | string }).stdout ?? '');
    }

    const parsed = parseReport(report);
    assert.ok(parsed.length > 0, `the child produced no parsable report:\n${report}`);

    return parsed;
  };

  it('classifies every peer identically whether or not NODE_PATH points at the pnpm store', () => {
    const withoutNodePath = classifyInChild(undefined);
    const withNodePath = classifyInChild(
      path.join(repoRoot, 'node_modules', '.pnpm', 'node_modules'),
    );

    assert.deepEqual(
      withNodePath,
      withoutNodePath,
      'NODE_PATH changed the classification. Resolution must walk node_modules by hand — the ' +
        'moment it consults NODE_PATH, the check measures the launcher instead of the tree, and ' +
        'reports peers as SHARED that the backend cannot actually resolve.',
    );
  });

  it('agrees with the in-process measurement when this process has no NODE_PATH', () => {
    // Not a duplicate of the test above: that one proves the child is launcher-independent, this
    // one ties the exported function to the same answer. Skipped rather than failed when the
    // launcher poisoned us, since in that case the in-process side is not a valid baseline.
    if (process.env.NODE_PATH !== undefined) {
      return;
    }

    const allResults = checkPeerSingleton(repoRoot).flatMap((report) => report.results);
    assert.deepEqual(classifyInChild(undefined), peerAndStatus(allResults));
  });
});
