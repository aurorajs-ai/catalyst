/**
 * Behavior contract for the `PostToolUse` hook `track-active-change.ts` — binds
 * the "active" OpenSpec change (the one currently being edited) to
 * `.claude/.cache/active-change.json`, so `stop-completion-guard.ts` can nudge
 * on unfinished `tasks.md` without guessing which change is in flight.
 *
 * Runner: Node's built-in test runner through `tsx`, same pattern as
 * `.claude/hooks/architecture-checkpoint.test.ts` and
 * `.claude/hooks/inject-prompt-context.test.ts`. Invoke via
 * `npx tsx --test .claude/hooks/track-active-change.test.ts`.
 *
 * Two testing strategies, deliberately:
 *   - `extractActiveChangeName` (pure path classifier): called directly, no
 *     filesystem or subprocess involved.
 *   - Full hook behavior (writes `active-change.json` on a real edit): spawned
 *     as a REAL subprocess against an isolated fixture repo root, matching how
 *     Claude Code actually invokes it (stdin JSON in, cache file written out).
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';

import { extractActiveChangeName } from './track-active-change.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HOOK_PATH = join(__dirname, 'track-active-change.ts');

describe('extractActiveChangeName (pure)', () => {
  it('extracts the change name from a path inside openspec/changes/<change>/', () => {
    assert.equal(
      extractActiveChangeName('openspec/changes/add-foo/tasks.md'),
      'add-foo',
    );
  });

  it('extracts the change name from a nested file inside the change folder', () => {
    assert.equal(
      extractActiveChangeName('openspec/changes/add-foo/specs/bar/spec.md'),
      'add-foo',
    );
  });

  it('returns null for a path inside openspec/changes/archive/', () => {
    assert.equal(
      extractActiveChangeName('openspec/changes/archive/2026-04-18-old-change/proposal.md'),
      null,
    );
  });

  it('returns null for a path outside openspec/changes/ entirely', () => {
    assert.equal(extractActiveChangeName('backend/src/@app/iam/tag/tag.handler.ts'), null);
  });

  it('returns null for the openspec/changes/ root itself (no change segment)', () => {
    assert.equal(extractActiveChangeName('openspec/changes/README.md'), null);
  });

  it('returns null for an unrelated openspec/ path', () => {
    assert.equal(extractActiveChangeName('openspec/config.yaml'), null);
  });
});

describe('full hook subprocess', () => {
  let root: string;
  const cachePath = () => join(root, '.claude', '.cache', 'active-change.json');

  before(() => {
    root = mkdtempSync(join(tmpdir(), 'track-active-change-'));
    writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
  });

  after(() => {
    rmSync(root, { recursive: true, force: true });
  });

  function runHook(toolInput: { file_path?: string }): { status: number | null; stdout: string; stderr: string } {
    const result = spawnSync('npx', ['tsx', HOOK_PATH], {
      input: JSON.stringify({ tool_name: 'Edit', tool_input: toolInput, cwd: root }),
      cwd: root,
      encoding: 'utf-8',
    });
    return { status: result.status, stdout: result.stdout, stderr: result.stderr };
  }

  it('binds the active change on an edit inside a change folder', () => {
    if (existsSync(cachePath())) rmSync(cachePath());
    const { status } = runHook({ file_path: join(root, 'openspec/changes/add-widget/tasks.md') });
    assert.equal(status, 0);
    assert.ok(existsSync(cachePath()), 'expected active-change.json to be written');
    const binding = JSON.parse(readFileSync(cachePath(), 'utf-8')) as { change: string; lastTouch: string };
    assert.equal(binding.change, 'add-widget');
    assert.ok(!Number.isNaN(Date.parse(binding.lastTouch)), 'lastTouch must be a valid ISO timestamp');
  });

  it('overwrites the binding when a later edit touches a DIFFERENT change', () => {
    runHook({ file_path: join(root, 'openspec/changes/add-widget/tasks.md') });
    runHook({ file_path: join(root, 'openspec/changes/add-other/proposal.md') });
    const binding = JSON.parse(readFileSync(cachePath(), 'utf-8')) as { change: string };
    assert.equal(binding.change, 'add-other');
  });

  it('ignores an edit under openspec/changes/archive/ — does not touch an existing binding', () => {
    writeFileSync(
      cachePath(),
      JSON.stringify({ change: 'add-widget', lastTouch: new Date().toISOString() }),
    );
    const before = readFileSync(cachePath(), 'utf-8');
    const { status } = runHook({
      file_path: join(root, 'openspec/changes/archive/2026-04-18-old-change/proposal.md'),
    });
    assert.equal(status, 0);
    assert.equal(readFileSync(cachePath(), 'utf-8'), before, 'binding must stay untouched');
  });

  it('ignores an edit to a non-change path — no cache file created', () => {
    if (existsSync(cachePath())) rmSync(cachePath());
    const { status } = runHook({ file_path: join(root, 'backend/src/@app/iam/tag/tag.handler.ts') });
    assert.equal(status, 0);
    assert.equal(existsSync(cachePath()), false);
  });

  it('never blocks on malformed stdin — exits 0 with no crash', () => {
    const result = spawnSync('npx', ['tsx', HOOK_PATH], {
      input: '{ not json',
      cwd: root,
      encoding: 'utf-8',
    });
    assert.equal(result.status, 0);
  });

  it('never blocks when tool_input has no file_path', () => {
    const result = spawnSync('npx', ['tsx', HOOK_PATH], {
      input: JSON.stringify({ tool_name: 'Edit', tool_input: {}, cwd: root }),
      cwd: root,
      encoding: 'utf-8',
    });
    assert.equal(result.status, 0);
  });
});
