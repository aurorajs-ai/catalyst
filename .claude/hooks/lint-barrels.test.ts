/**
 * Behavior contract for `resolveRepoRoot` — runs against the REAL function
 * exported from `./lint-barrels.ts` (no re-implementation), so a regression in
 * the root-resolution rule makes this test fail.
 *
 * Runner: Node's built-in test runner (`node --test`) through `tsx` for the TS
 * source — the same lightweight pattern as `architecture-checkpoint.test.ts`.
 * Invoke via `pnpm test:hooks`.
 *
 * Why this exists: the hook anchors its whole analysis on `repoRoot` —
 * `unitOf()` classifies a file by checking its path starts with
 * `<repoRoot>/backend/src`, and the tsconfig aliases are read from
 * `<repoRoot>/backend/tsconfig.json`. Taking that root from
 * `CLAUDE_PROJECT_DIR` breaks inside a git worktree: the variable points at the
 * checkout where the session started, while the edited file lives somewhere
 * else entirely.
 *
 * The failure is a FALSE NEGATIVE, not a false alarm: nothing matches,
 * `unitOf()` returns `undefined`, and the hook emits no finding at all — it
 * silently approves every file it is handed. Measured on
 * `frontend/src/app/domains/admin/apps/tools/tools.routes.ts`: 30 findings with
 * the correct root, 0 with the main checkout's.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { resolveRepoRoot } from './lint-barrels.ts';

const HOOK = fileURLToPath(new URL('./lint-barrels.ts', import.meta.url));

let tmpRoot: string;
let worktreeRoot: string;
let sessionRoot: string;
let governedFile: string;

before(() => {
  tmpRoot = mkdtempSync(join(tmpdir(), 'lint-barrels-root-'));

  // A worktree checkout: carries the root marker and a governed source file.
  worktreeRoot = join(tmpRoot, 'worktrees', 'some-branch');
  mkdirSync(join(worktreeRoot, 'blueprint'), { recursive: true });
  writeFileSync(join(worktreeRoot, 'blueprint', 'harness-rules-index.json'), '{"byId":{}}');
  const governedDir = join(worktreeRoot, 'backend', 'src', '@app', 'iam', 'user');
  mkdirSync(governedDir, { recursive: true });
  governedFile = join(governedDir, 'iam-user.service.ts');
  writeFileSync(governedFile, 'export class IamUserService {}');

  // The checkout the session started from — a DIFFERENT directory, which is
  // what CLAUDE_PROJECT_DIR would point at.
  sessionRoot = join(tmpRoot, 'main-checkout');
  mkdirSync(join(sessionRoot, 'blueprint'), { recursive: true });
  writeFileSync(join(sessionRoot, 'blueprint', 'harness-rules-index.json'), '{"byId":{}}');
});

after(() => {
  rmSync(tmpRoot, { recursive: true, force: true });
});

describe('resolveRepoRoot', () => {
  it('resolves the root from the edited file, not from CLAUDE_PROJECT_DIR', () => {
    assert.equal(resolveRepoRoot(governedFile, sessionRoot), worktreeRoot);
  });

  it('resolves the root for a file sitting directly inside it, one level up', () => {
    const shallow = join(worktreeRoot, 'stray-at-the-root.ts');
    writeFileSync(shallow, 'export const stray = 1;');
    assert.equal(resolveRepoRoot(shallow, sessionRoot), worktreeRoot);
  });

  it('picks the innermost checkout when one marker root is nested inside another', () => {
    // The real shape this fix exists for: `.claude/worktrees/<branch>/` lives
    // INSIDE the main checkout, so both carry the marker and the walk meets the
    // inner one first. The nearest root is the one that holds the file.
    const outer = join(tmpRoot, 'nested-case');
    const inner = join(outer, '.claude', 'worktrees', 'a-branch');
    for (const root of [outer, inner]) {
      mkdirSync(join(root, 'blueprint'), { recursive: true });
      writeFileSync(join(root, 'blueprint', 'harness-rules-index.json'), '{"byId":{}}');
    }
    const nested = join(inner, 'backend', 'src', '@app', 'thing.ts');
    mkdirSync(join(inner, 'backend', 'src', '@app'), { recursive: true });
    writeFileSync(nested, 'export const thing = 1;');
    assert.equal(resolveRepoRoot(nested, sessionRoot), inner);
  });

  it('falls back rather than resolving a relative path against the process cwd', () => {
    assert.equal(resolveRepoRoot('backend/src/@app/relative.ts', sessionRoot), sessionRoot);
  });

  it('falls back to the given default when no marker is found above the file', () => {
    const orphanDir = join(tmpRoot, 'orphan', 'nested');
    mkdirSync(orphanDir, { recursive: true });
    const orphan = join(orphanDir, 'stray.ts');
    writeFileSync(orphan, 'export const stray = 1;');
    assert.equal(resolveRepoRoot(orphan, sessionRoot), sessionRoot);
  });
});

/**
 * The unit tests above only prove the resolver. They would all stay green if a
 * future edit reverted `main()` to reading `CLAUDE_PROJECT_DIR` directly and
 * left `resolveRepoRoot` behind as dead code — which is exactly how the bug
 * survived unnoticed. This one runs the hook as a real process, the way the
 * settings entry does, and asserts it still reports on a file that lives
 * outside `CLAUDE_PROJECT_DIR`.
 *
 * It has teeth: with the root taken from `CLAUDE_PROJECT_DIR`, that directory
 * has no `blueprint/harness-rules-index.json`, `loadRuleMeta` throws, the hook's
 * fail-open swallows it, and stdout comes back empty.
 */
describe('the hook process, run against a file outside CLAUDE_PROJECT_DIR', () => {
  let checkout: string;
  let elsewhere: string;
  let offender: string;

  before(() => {
    checkout = join(tmpRoot, 'e2e-checkout');
    elsewhere = join(tmpRoot, 'e2e-elsewhere');
    mkdirSync(elsewhere, { recursive: true });

    mkdirSync(join(checkout, 'blueprint'), { recursive: true });
    writeFileSync(
      join(checkout, 'blueprint', 'harness-rules-index.json'),
      JSON.stringify({
        byId: {
          // HR-BARRELS-005 governs the deep-path check today (HR-BARRELS-001
          // was derogated in its favor — task 5.1/5.7 — and its successors
          // HR-BARRELS-003 and -004 were in turn derogated by T-45 and T-235);
          // this fixture mirrors the real catalog shape rather than a retired id.
          'HR-BARRELS-005': { severity: 'informational', state: 'active' },
          'HR-BARRELS-002': { severity: 'blocking', state: 'active' },
        },
      }),
    );
    mkdirSync(join(checkout, 'backend'), { recursive: true });
    writeFileSync(
      join(checkout, 'backend', 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { paths: { '@app/*': ['src/@app/*'] } } }),
    );

    const target = join(checkout, 'backend', 'src', '@app', 'bc', 'mod');
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, 'index.ts'), "export * from './thing';\n");
    writeFileSync(join(target, 'thing.ts'), 'export const thing = 1;\n');

    offender = join(checkout, 'backend', 'src', '@app', 'other', 'consumer.ts');
    mkdirSync(dirname(offender), { recursive: true });
    // Deep-path import instead of the module barrel — an HR-BARRELS-005 finding.
    writeFileSync(offender, "import { thing } from '@app/bc/mod/thing';\n");
  });

  it('reports the deep-path import instead of silently approving the file', () => {
    const run = spawnSync(process.execPath, ['--import', 'tsx', HOOK], {
      input: JSON.stringify({ tool_input: { file_path: offender } }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: elsewhere },
      encoding: 'utf-8',
    });

    assert.equal(run.status, 0, `hook exited ${run.status}: ${run.stderr}`);
    assert.match(run.stdout, /HR-BARRELS-005/);
    assert.match(run.stdout, /@app\/bc\/mod\/thing/);
  });
});

/**
 * Regression for task 5.7: the hook keeps its OWN `loadRuleMeta`, reading
 * `HR-BARRELS-001` independently of the shared script. Task 5.1 derogated
 * that id and replaced it with `HR-BARRELS-003` for the same deep-path
 * check — the shared script was re-pointed in 5.5, but the hook was not.
 * `HR-BARRELS-003` was itself later derogated and replaced by
 * `HR-BARRELS-004` (T-45), itself replaced by `HR-BARRELS-005` (T-235).
 *
 * This fixture mirrors the REAL current catalog shape (HR-BARRELS-001 and
 * HR-BARRELS-003 and -004 all derogated, HR-BARRELS-005 active/informational), not
 * the older fixture above (which fakes 001 as still active and therefore
 * stays green regardless of this bug). Under the current catalog, an
 * unfixed hook reads `rule001.state === 'active'` as false, `findings001`
 * becomes `[]`, and the hook goes silent — this is the false negative the
 * task describes.
 */
describe('the hook process, under the current catalog (HR-BARRELS-001, -003 and -004 derogated, HR-BARRELS-005 active)', () => {
  let checkout: string;
  let elsewhere: string;
  let offender: string;

  before(() => {
    checkout = join(tmpRoot, 'e2e-checkout-003');
    elsewhere = join(tmpRoot, 'e2e-elsewhere-003');
    mkdirSync(elsewhere, { recursive: true });

    mkdirSync(join(checkout, 'blueprint'), { recursive: true });
    writeFileSync(
      join(checkout, 'blueprint', 'harness-rules-index.json'),
      JSON.stringify({
        byId: {
          'HR-BARRELS-001': { severity: 'informational', state: 'derogated' },
          'HR-BARRELS-002': { severity: 'blocking', state: 'active' },
          'HR-BARRELS-003': { severity: 'informational', state: 'derogated' },
          'HR-BARRELS-004': { severity: 'informational', state: 'derogated' },
          'HR-BARRELS-005': { severity: 'informational', state: 'active' },
        },
      }),
    );
    mkdirSync(join(checkout, 'backend'), { recursive: true });
    writeFileSync(
      join(checkout, 'backend', 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { paths: { '@app/*': ['src/@app/*'] } } }),
    );

    const target = join(checkout, 'backend', 'src', '@app', 'bc', 'mod');
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, 'index.ts'), "export * from './thing';\n");
    writeFileSync(join(target, 'thing.ts'), 'export const thing = 1;\n');

    offender = join(checkout, 'backend', 'src', '@app', 'other', 'consumer.ts');
    mkdirSync(dirname(offender), { recursive: true });
    // Deep-path import instead of the module barrel — a deep-path finding,
    // governed today by HR-BARRELS-005, not the derogated HR-BARRELS-001/-003/-004.
    writeFileSync(offender, "import { thing } from '@app/bc/mod/thing';\n");
  });

  it('still reports the deep-path violation, attributed to HR-BARRELS-005', () => {
    const run = spawnSync(process.execPath, ['--import', 'tsx', HOOK], {
      input: JSON.stringify({ tool_input: { file_path: offender } }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: elsewhere },
      encoding: 'utf-8',
    });

    assert.equal(run.status, 0, `hook exited ${run.status}: ${run.stderr}`);
    assert.match(run.stdout, /HR-BARRELS-005/);
    assert.match(run.stdout, /@app\/bc\/mod\/thing/);
  });
});
