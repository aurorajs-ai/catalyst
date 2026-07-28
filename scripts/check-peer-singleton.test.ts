/**
 * TDD spec for `scripts/check-peer-singleton.ts`.
 *
 * Runner: `node --import tsx --test scripts/check-peer-singleton.test.ts`
 * (executed from the repo root; tsx is a root devDependency)
 *
 * Two layers:
 *
 *   1. The pure classification/reporting core, exercised on fabricated inputs.
 *   2. The REAL tree — the assertion that actually guards the change. If a future dependency edit
 *      reintroduces a second physical copy of a peer core-back declares, this file goes red.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';
import {
  checkPeerSingleton,
  classifyResolution,
  declaredPeers,
  duplicatedPeers,
  formatReport,
  resolutionSides,
  resolveFrom,
  unresolvablePeers,
  type PeerResolution,
} from './check-peer-singleton.js';

const repoRoot = path.resolve(import.meta.dirname, '..');

/** Builds a fabricated result row, so the pure functions can be driven without touching disk. */
const row = (
  peer: string,
  fromConsumer: string | null,
  fromPackage: string | null,
): PeerResolution => ({
  peer,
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

// ── declaredPeers / resolveFrom (filesystem-backed, real tree) ────────────────

describe('declaredPeers', () => {
  it('reads the peer list from packages/core-back/package.json', () => {
    const peers = declaredPeers(repoRoot);

    assert.ok(peers.length > 0, 'core-back must declare at least one peer');
    assert.ok(peers.includes('@nestjs/common'), '@nestjs/common is the canonical shared peer');
    assert.ok(peers.includes('drizzle-orm'), 'drizzle-orm is the peer whose identity matters most');
  });

  it('returns the list sorted, so the report is stable across runs', () => {
    const peers = declaredPeers(repoRoot);

    assert.deepEqual(peers, [...peers].sort());
  });
});

describe('resolveFrom', () => {
  it('returns null for a specifier that does not exist', () => {
    const { consumerDir } = resolutionSides(repoRoot);

    assert.equal(resolveFrom('this-package-does-not-exist-xyz', consumerDir), null);
  });

  it('returns an absolute realpath for a specifier that does exist', () => {
    const { consumerDir } = resolutionSides(repoRoot);
    const resolved = resolveFrom('@nestjs/common', consumerDir);

    assert.ok(resolved !== null, '@nestjs/common must resolve from backend/src');
    assert.ok(path.isAbsolute(resolved), 'the resolved path must be absolute');
  });
});

// ── The real-tree guard — this is the regression that matters ─────────────────

/**
 * The defining property of the change `consolidate-core-back-into-monorepo`: every dependency
 * core-back declares as a peer AND the backend can resolve must be ONE physical file.
 *
 * Two copies is not cosmetic — it produces two runtime CLASSES. That is what broke `nest start`
 * (`TS2345` on `ConfigService`'s private `internalConfig`) and NestJS DI in e2e before the
 * consolidation, and what a `pg` range skew silently reintroduced for `pg`, `drizzle-orm` and
 * `@nestjs-modules/mailer` after it.
 */
describe('the real dependency tree', () => {
  it('resolves every resolvable core-back peer to exactly one physical file', () => {
    const results = checkPeerSingleton(repoRoot);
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
    const results = checkPeerSingleton(repoRoot);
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
    const { consumerDir, packageDir } = resolutionSides(repoRoot);

    assert.equal(resolveFrom('@nestjs/common', consumerDir), resolveFrom('@nestjs/common', packageDir));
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
    results.map((result) => `${result.peer} ${result.status}`);

  /** Parses the report's `  [STATUS] peer` rows back into `peer STATUS` strings. */
  const parseReport = (report: string): string[] =>
    [...report.matchAll(/^ {2}\[([A-Z-]+)] (\S+)$/gm)].map((match) => `${match[2]} ${match[1]}`);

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

    assert.deepEqual(classifyInChild(undefined), peerAndStatus(checkPeerSingleton(repoRoot)));
  });
});
