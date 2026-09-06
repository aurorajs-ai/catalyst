/**
 * TDD spec for `scripts/backlog/launch.ts` (tasks 3.9/3.10).
 *
 * Runner: `node --import tsx --test scripts/backlog/launch.test.ts`
 *
 * Covers: `loadLaneConfig` parsing `lanes.json`'s shape via native `JSON.parse` (the hand-rolled
 * YAML parser was retired — a private parser is unowned complexity `JSON.parse` doesn't have);
 * `resolveLane` — tier:complex refused on lane:local, only tier:minor accepted on
 * lane:local, path:direct/path:sdd resolving to sonnet/opus on the frontier lane (implements
 * `specs/backlog-task-dispatcher/spec.md` — "Per-lane launch preparation"); `buildLaunch`'s exact
 * command/args/env/cwd/timeout per lane (design.md — Component design, Executor prompt contract);
 * `checkLocalModelLoaded` against LM Studio's `/api/v0/models` shape (implements
 * "Local-lane model readiness check", Phase 1 spike 1.6's finding: match on `id` AND
 * `state === "loaded"`); and `resetInjectorCache` (Phase 1 spike 1.3's finding: the
 * business-rules injector's cache must be reset per dispatch attempt).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  buildLaunch,
  checkLocalModelLoaded,
  loadLaneConfig,
  resetInjectorCache,
  resolveLane,
  RESOLVE_LANE_REFUSAL,
  type FrontierLaneProfile,
  type LocalLaneProfile,
} from './launch.js';
import { EXECUTION_PATH, LANE, TIER, type SlotInfo, type Task } from './types.js';

const LANES_JSON_PATH = path.join(import.meta.dirname, 'lanes.json');

const baseTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'AU-1',
  status: 'Queued',
  tier: TIER.MINOR,
  lane: LANE.LOCAL,
  path: EXECUTION_PATH.DIRECT,
  filesToTouch: [],
  dependsOn: [],
  attempts: 0,
  priority: 0,
  queuedAt: 0,
  ...overrides,
});

const slot: SlotInfo = {
  name: 'dispatch-a',
  path: '/slots/dispatch-a',
  lane: LANE.LOCAL,
  taskId: 'AU-1',
  pid: 111,
  lockfileHash: 'abc',
};

// ── loadLaneConfig ─────────────────────────────────────────────────────────────

describe('loadLaneConfig', () => {
  it('parses the real lanes.json shape', () => {
    const config = loadLaneConfig(LANES_JSON_PATH);

    assert.equal(config.slotsRoot, '.claude/worktrees');
    assert.deepEqual(config.slots, ['dispatch-a', 'dispatch-b', 'dispatch-c']);
    assert.equal(config.attempts, 3);

    assert.equal(config.lanes.local.settings, 'scripts/backlog/lanes/local.settings.json');
    assert.equal(config.lanes.local.maxParallel, 1);
    assert.equal(config.lanes.local.bare, true);
    assert.equal(config.lanes.local.effort, 'medium');
    assert.equal(config.lanes.local.maxTurns, 40);
    assert.equal(config.lanes.local.timeoutMinutes, 30);

    assert.equal(config.lanes.frontier.settings, 'scripts/backlog/lanes/frontier.settings.json');
    assert.equal(config.lanes.frontier.maxParallel, 2);
    assert.equal(config.lanes.frontier.bare, false);
    assert.deepEqual(config.lanes.frontier.model, { direct: 'sonnet', sdd: 'opus' });
    assert.equal(config.lanes.frontier.maxTurns, 120);
    assert.equal(config.lanes.frontier.maxBudgetUsd, 5);
    assert.equal(config.lanes.frontier.timeoutMinutes, 90);
  });

  it('parses a minimal synthetic file with the same shape', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-lanes-'));
    const file = path.join(dir, 'lanes.json');
    fs.writeFileSync(
      file,
      JSON.stringify({
        slotsRoot: '.claude/worktrees',
        slots: ['dispatch-a', 'dispatch-b'],
        attempts: 3,
        lanes: {
          local: {
            settings: 'scripts/backlog/lanes/local.settings.json',
            maxParallel: 1,
            bare: true,
            effort: 'medium',
            maxTurns: 40,
            timeoutMinutes: 30,
          },
          frontier: {
            settings: 'scripts/backlog/lanes/frontier.settings.json',
            maxParallel: 2,
            bare: false,
            model: { direct: 'sonnet', sdd: 'opus' },
            maxTurns: 120,
            maxBudgetUsd: 5,
            timeoutMinutes: 90,
          },
        },
      }),
    );

    const config = loadLaneConfig(file);
    assert.deepEqual(config.slots, ['dispatch-a', 'dispatch-b']);
    assert.equal(config.lanes.local.maxTurns, 40);
    assert.deepEqual(config.lanes.frontier.model, { direct: 'sonnet', sdd: 'opus' });
  });

  it('throws a descriptive error on a malformed field type', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-lanes-'));
    const file = path.join(dir, 'lanes.json');
    fs.writeFileSync(file, JSON.stringify({ slotsRoot: 123, slots: [], attempts: 3, lanes: { local: {}, frontier: { model: {} } } }));

    assert.throws(() => loadLaneConfig(file), /expected a string at "slotsRoot"/);
  });
});

// ── resolveLane ────────────────────────────────────────────────────────────────

describe('resolveLane', () => {
  it('refuses tier:complex on lane:local', () => {
    const result = resolveLane(baseTask({ tier: TIER.COMPLEX, lane: LANE.LOCAL }));
    assert.deepEqual(result, { kind: 'refused', reason: RESOLVE_LANE_REFUSAL.COMPLEX_ON_LOCAL });
  });

  it('refuses tier:medium on lane:local (only tier:minor is accepted locally)', () => {
    const result = resolveLane(baseTask({ tier: TIER.MEDIUM, lane: LANE.LOCAL }));
    assert.deepEqual(result, { kind: 'refused', reason: RESOLVE_LANE_REFUSAL.NON_MINOR_ON_LOCAL });
  });

  it('accepts tier:minor on lane:local', () => {
    const result = resolveLane(baseTask({ tier: TIER.MINOR, lane: LANE.LOCAL }));
    assert.deepEqual(result, { kind: 'local' });
  });

  it('resolves path:direct to sonnet on the frontier lane', () => {
    const result = resolveLane(baseTask({ lane: LANE.FRONTIER, path: EXECUTION_PATH.DIRECT, tier: TIER.MEDIUM }));
    assert.deepEqual(result, { kind: 'frontier', model: 'sonnet' });
  });

  it('resolves path:sdd to opus on the frontier lane', () => {
    const result = resolveLane(baseTask({ lane: LANE.FRONTIER, path: EXECUTION_PATH.SDD, tier: TIER.COMPLEX }));
    assert.deepEqual(result, { kind: 'frontier', model: 'opus' });
  });

  it('refuses a task missing tier/lane/path triage', () => {
    const result = resolveLane(baseTask({ tier: undefined }));
    assert.deepEqual(result, { kind: 'refused', reason: RESOLVE_LANE_REFUSAL.MISSING_TRIAGE });
  });
});

// ── buildLaunch ────────────────────────────────────────────────────────────────

describe('buildLaunch', () => {
  const localProfile: LocalLaneProfile = {
    settings: 'scripts/backlog/lanes/local.settings.json',
    maxParallel: 1,
    bare: true,
    effort: 'medium',
    maxTurns: 40,
    timeoutMinutes: 30,
  };
  const localSettings = {
    model: 'qwen/qwen3.8-27b',
    env: { ANTHROPIC_BASE_URL: 'http://localhost:1234', ANTHROPIC_AUTH_TOKEN: 'lmstudio' },
    permissions: { allow: ['Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash(pnpm --filter * test*)'] },
  };

  it('builds the exact local-lane command, in the design-mandated flag order', () => {
    const launch = buildLaunch({
      task: baseTask(),
      lane: 'local',
      slot,
      attempt: 1,
      prompt: 'assembled prompt text',
      laneProfile: localProfile,
      settings: localSettings,
      mainCheckoutPath: '/Users/carlos/Projects/aurora/aurora-catalyst',
      workerSystemPromptPath: '.claude/skills/catalyst-backlog/worker-system-prompt.md',
    });

    assert.equal(launch.command, 'claude');
    assert.deepEqual(launch.args, [
      '-p',
      'assembled prompt text',
      '--bare',
      '--strict-mcp-config',
      '--disable-slash-commands',
      '--setting-sources',
      'project',
      '--append-system-prompt-file',
      '.claude/skills/catalyst-backlog/worker-system-prompt.md',
      '--permission-mode',
      'dontAsk',
      '--allowedTools',
      'Read Grep Glob Edit Write Bash(pnpm --filter * test*)',
      '--effort',
      'medium',
      '--max-turns',
      '40',
      '--output-format',
      'stream-json',
      '--verbose',
      '--model',
      'qwen/qwen3.8-27b',
    ]);
    assert.equal(launch.cwd, slot.path);
    assert.equal(launch.timeoutMs, 30 * 60_000);
    assert.deepEqual(launch.env, {
      BACKLOG_DISPATCH_ACTIVE: '1',
      BACKLOG_CWD: '/Users/carlos/Projects/aurora/aurora-catalyst',
      CLAUDE_PROJECT_DIR: slot.path,
      ANTHROPIC_BASE_URL: 'http://localhost:1234',
      ANTHROPIC_AUTH_TOKEN: 'lmstudio',
    });
  });

  const frontierProfile: FrontierLaneProfile = {
    settings: 'scripts/backlog/lanes/frontier.settings.json',
    maxParallel: 2,
    bare: false,
    model: { direct: 'sonnet', sdd: 'opus' },
    maxTurns: 120,
    maxBudgetUsd: 5,
    timeoutMinutes: 90,
  };
  const frontierSettings = { model: 'sonnet' };

  it('builds the exact frontier-lane command, in the design-mandated flag order', () => {
    const launch = buildLaunch({
      task: baseTask({ lane: LANE.FRONTIER, path: EXECUTION_PATH.DIRECT }),
      lane: 'frontier',
      slot: { ...slot, lane: LANE.FRONTIER },
      attempt: 1,
      prompt: 'trabajemos AU-1',
      laneProfile: frontierProfile,
      settings: frontierSettings,
      mainCheckoutPath: '/Users/carlos/Projects/aurora/aurora-catalyst',
      model: 'sonnet',
    });

    assert.equal(launch.command, 'claude');
    assert.deepEqual(launch.args, [
      '-p',
      'trabajemos AU-1',
      '--permission-mode',
      'dontAsk',
      '--max-turns',
      '120',
      '--max-budget-usd',
      '5',
      '--output-format',
      'stream-json',
      '--verbose',
      '--model',
      'sonnet',
    ]);
    assert.equal(launch.timeoutMs, 90 * 60_000);
    assert.deepEqual(launch.env, {
      BACKLOG_DISPATCH_ACTIVE: '1',
      BACKLOG_CWD: '/Users/carlos/Projects/aurora/aurora-catalyst',
      CLAUDE_PROJECT_DIR: slot.path,
    });
  });

  it('resolves the frontier model to opus for path:sdd', () => {
    const launch = buildLaunch({
      task: baseTask({ lane: LANE.FRONTIER, path: EXECUTION_PATH.SDD }),
      lane: 'frontier',
      slot: { ...slot, lane: LANE.FRONTIER },
      attempt: 1,
      prompt: 'trabajemos AU-1',
      laneProfile: frontierProfile,
      settings: frontierSettings,
      mainCheckoutPath: '/repo',
      model: 'opus',
    });
    assert.ok(launch.args.includes('opus'));
  });
});

// ── checkLocalModelLoaded ──────────────────────────────────────────────────────

describe('checkLocalModelLoaded', () => {
  const jsonResponse = (body: unknown, ok = true): typeof fetch =>
    (async () =>
      ({
        ok,
        json: async () => body,
      }) as unknown as Response) as unknown as typeof fetch;

  it('is true when the configured model is loaded (Phase 1 spike 1.6 shape)', async () => {
    const fetchImpl = jsonResponse({
      data: [
        { id: 'qwen/qwen3.8-27b', state: 'loaded', loaded_context_length: 80896 },
        { id: 'other/model', state: 'not-loaded' },
      ],
    });
    const loaded = await checkLocalModelLoaded(fetchImpl, 'http://localhost:1234', 'qwen/qwen3.8-27b');
    assert.equal(loaded, true);
  });

  it('is false when the configured model is present but not loaded', async () => {
    const fetchImpl = jsonResponse({ data: [{ id: 'qwen/qwen3.8-27b', state: 'not-loaded' }] });
    const loaded = await checkLocalModelLoaded(fetchImpl, 'http://localhost:1234', 'qwen/qwen3.8-27b');
    assert.equal(loaded, false);
  });

  it('is false when the configured model is absent from the response', async () => {
    const fetchImpl = jsonResponse({ data: [{ id: 'other/model', state: 'loaded' }] });
    const loaded = await checkLocalModelLoaded(fetchImpl, 'http://localhost:1234', 'qwen/qwen3.8-27b');
    assert.equal(loaded, false);
  });

  it('is false when the HTTP response itself is not ok', async () => {
    const fetchImpl = jsonResponse({ data: [] }, false);
    const loaded = await checkLocalModelLoaded(fetchImpl, 'http://localhost:1234', 'qwen/qwen3.8-27b');
    assert.equal(loaded, false);
  });

  it('requests the documented /api/v0/models endpoint under the given base URL', async () => {
    const requestedUrls: string[] = [];
    const fetchImpl = (async (url: string) => {
      requestedUrls.push(String(url));
      return { ok: true, json: async () => ({ data: [] }) } as unknown as Response;
    }) as unknown as typeof fetch;

    await checkLocalModelLoaded(fetchImpl, 'http://localhost:1234', 'qwen/qwen3.8-27b');
    assert.deepEqual(requestedUrls, ['http://localhost:1234/api/v0/models']);
  });
});

// ── resetInjectorCache ─────────────────────────────────────────────────────────

describe('resetInjectorCache', () => {
  it('deletes .claude/.cache/br-injected.json when present (Phase 1 spike 1.3 finding)', () => {
    const slotDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-slot-'));
    const cacheDir = path.join(slotDir, '.claude', '.cache');
    fs.mkdirSync(cacheDir, { recursive: true });
    const cacheFile = path.join(cacheDir, 'br-injected.json');
    fs.writeFileSync(cacheFile, '{"AU-1":["BR-1"]}');

    resetInjectorCache(slotDir);

    assert.equal(fs.existsSync(cacheFile), false);
  });

  it('is a no-op when the cache file does not exist', () => {
    const slotDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-slot-'));
    assert.doesNotThrow(() => resetInjectorCache(slotDir));
  });
});
