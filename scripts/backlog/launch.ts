/**
 * launch.ts — per-lane launch preparation: lane/model resolution, the exact `claude` command for
 * each lane, and the LM Studio readiness check.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Per-lane launch preparation",
 * "Local-lane model readiness check"; `specs/headless-harness-execution/spec.md` — "Sub-agent
 * model resolution inside a worker" (the model alias the frontier lane resolves to is exactly the
 * one `catalyst-delegation`'s per-task table would use for `path:direct`/`path:sdd`).
 *
 * Every function here is pure or takes its side effects injected (`fetchImpl`), so the module is
 * unit-testable without a real LM Studio server, a real `claude` process, or a real filesystem
 * beyond the temp dirs the tests create — see design.md's Component design (`launch` row) and its
 * Executor prompt contract / lane profile examples.
 */
import fs from 'node:fs';
import path from 'node:path';
import { EXECUTION_PATH, LANE, TIER, type Lane, type SlotInfo, type Task } from './types.js';

// ── lanes.json (native JSON.parse — no hand-rolled parser to own, unlike the retired lanes.yaml) ──
//
// A private YAML parser was unowned complexity: JSON needs none, since `JSON.parse` is a native,
// already-owned primitive. The shape-validation helpers below stay — `JSON.parse` guarantees valid
// syntax, not the right field types — but there is no tokenizer/parser left to maintain or test.

function asRecord(value: unknown, path_: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`lanes.json: expected an object at "${path_}"`);
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown, path_: string): string {
  if (typeof value !== 'string') {
    throw new Error(`lanes.json: expected a string at "${path_}"`);
  }
  return value;
}

function asNumber(value: unknown, path_: string): number {
  if (typeof value !== 'number') {
    throw new Error(`lanes.json: expected a number at "${path_}"`);
  }
  return value;
}

function asBoolean(value: unknown, path_: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`lanes.json: expected a boolean at "${path_}"`);
  }
  return value;
}

function asStringArray(value: unknown, path_: string): string[] {
  if (!Array.isArray(value)) {
    throw new Error(`lanes.json: expected an array at "${path_}"`);
  }
  return value.map((item, index) => asString(item, `${path_}[${index}]`));
}

export interface LocalLaneProfile {
  settings: string;
  maxParallel: number;
  bare: true;
  effort: string;
  maxTurns: number;
  timeoutMinutes: number;
}

export interface FrontierLaneProfile {
  settings: string;
  maxParallel: number;
  bare: false;
  model: { direct: string; sdd: string };
  maxTurns: number;
  maxBudgetUsd: number;
  timeoutMinutes: number;
}

export interface LanesConfig {
  slotsRoot: string;
  slots: string[];
  attempts: number;
  lanes: { local: LocalLaneProfile; frontier: FrontierLaneProfile };
}

/** Reads and parses `lanes.json` into a typed `LanesConfig`, per design.md's Component design. */
export function loadLaneConfig(lanesJsonPath: string): LanesConfig {
  const parsed = JSON.parse(fs.readFileSync(lanesJsonPath, 'utf8')) as Record<string, unknown>;
  const lanes = asRecord(parsed.lanes, 'lanes');
  const local = asRecord(lanes.local, 'lanes.local');
  const frontier = asRecord(lanes.frontier, 'lanes.frontier');
  const frontierModel = asRecord(frontier.model, 'lanes.frontier.model');

  return {
    slotsRoot: asString(parsed.slotsRoot, 'slotsRoot'),
    slots: asStringArray(parsed.slots, 'slots'),
    attempts: asNumber(parsed.attempts, 'attempts'),
    lanes: {
      local: {
        settings: asString(local.settings, 'lanes.local.settings'),
        maxParallel: asNumber(local.maxParallel, 'lanes.local.maxParallel'),
        bare: asBoolean(local.bare, 'lanes.local.bare') as true,
        effort: asString(local.effort, 'lanes.local.effort'),
        maxTurns: asNumber(local.maxTurns, 'lanes.local.maxTurns'),
        timeoutMinutes: asNumber(local.timeoutMinutes, 'lanes.local.timeoutMinutes'),
      },
      frontier: {
        settings: asString(frontier.settings, 'lanes.frontier.settings'),
        maxParallel: asNumber(frontier.maxParallel, 'lanes.frontier.maxParallel'),
        bare: asBoolean(frontier.bare, 'lanes.frontier.bare') as false,
        model: {
          direct: asString(frontierModel.direct, 'lanes.frontier.model.direct'),
          sdd: asString(frontierModel.sdd, 'lanes.frontier.model.sdd'),
        },
        maxTurns: asNumber(frontier.maxTurns, 'lanes.frontier.maxTurns'),
        maxBudgetUsd: asNumber(frontier.maxBudgetUsd, 'lanes.frontier.maxBudgetUsd'),
        timeoutMinutes: asNumber(frontier.timeoutMinutes, 'lanes.frontier.timeoutMinutes'),
      },
    },
  };
}

// ── resolveLane ────────────────────────────────────────────────────────────────

export const RESOLVE_LANE_REFUSAL = {
  MISSING_TRIAGE: 'missing-triage',
  COMPLEX_ON_LOCAL: 'complex-on-local',
  NON_MINOR_ON_LOCAL: 'non-minor-on-local',
} as const;

export type ResolveLaneRefusal = (typeof RESOLVE_LANE_REFUSAL)[keyof typeof RESOLVE_LANE_REFUSAL];

export type ResolveLaneResult =
  | { kind: 'refused'; reason: ResolveLaneRefusal }
  | { kind: 'local' }
  | { kind: 'frontier'; model: 'sonnet' | 'opus' };

/**
 * Resolves a triaged task to its lane's launch shape: `tier:complex` is refused on `lane:local`
 * (design.md decision (n): the local lane takes `tier:minor` only, for now — Phase 0 measured one
 * Minor task, not a Medium), and the frontier lane's orchestrator model follows `path` per
 * design.md decision (g), matching the `catalyst-delegation` per-task model table (Sonnet for
 * direct work, Opus for propose/design/verify-shaped SDD work).
 */
export function resolveLane(task: Task): ResolveLaneResult {
  if (!task.tier || !task.lane || !task.path) {
    return { kind: 'refused', reason: RESOLVE_LANE_REFUSAL.MISSING_TRIAGE };
  }

  if (task.lane === LANE.LOCAL) {
    if (task.tier === TIER.COMPLEX) {
      return { kind: 'refused', reason: RESOLVE_LANE_REFUSAL.COMPLEX_ON_LOCAL };
    }
    if (task.tier !== TIER.MINOR) {
      return { kind: 'refused', reason: RESOLVE_LANE_REFUSAL.NON_MINOR_ON_LOCAL };
    }
    return { kind: 'local' };
  }

  const model = task.path === EXECUTION_PATH.SDD ? 'opus' : 'sonnet';
  return { kind: 'frontier', model };
}

// ── buildLaunch ────────────────────────────────────────────────────────────────

export interface LocalLaneSettings {
  model: string;
  env?: Record<string, string>;
  permissions: { allow: string[] };
}

export interface FrontierLaneSettings {
  model: string;
}

export interface Launch {
  command: string;
  args: string[];
  env: Record<string, string>;
  cwd: string;
  timeoutMs: number;
}

interface BuildLaunchCommonInput {
  task: Task;
  slot: SlotInfo;
  attempt: number;
  prompt: string;
  mainCheckoutPath: string;
}

export interface BuildLocalLaunchInput extends BuildLaunchCommonInput {
  lane: 'local';
  laneProfile: LocalLaneProfile;
  settings: LocalLaneSettings;
  workerSystemPromptPath: string;
}

export interface BuildFrontierLaunchInput extends BuildLaunchCommonInput {
  lane: 'frontier';
  laneProfile: FrontierLaneProfile;
  settings: FrontierLaneSettings;
  /** Resolved by `resolveLane` — sonnet for `path:direct`, opus for `path:sdd`. */
  model: 'sonnet' | 'opus';
}

export type BuildLaunchInput = BuildLocalLaunchInput | BuildFrontierLaunchInput;

/**
 * Builds the exact per-lane `claude` command: flags in the design-mandated order (design.md's
 * Executor prompt contract), env carrying the dispatcher's own sentinel vars plus the lane
 * profile's env (Phase 1 spike 1.1's finding: spawn-env is the default injection mechanism, NOT
 * `--settings`, which stays a validated fallback), `cwd` set to the slot, and `timeoutMs` from the
 * lane's `timeoutMinutes`. Pure — no filesystem or process access.
 */
export function buildLaunch(input: BuildLaunchInput): Launch {
  const baseEnv: Record<string, string> = {
    BACKLOG_DISPATCH_ACTIVE: '1',
    BACKLOG_CWD: input.mainCheckoutPath,
    CLAUDE_PROJECT_DIR: input.slot.path,
  };

  if (input.lane === 'local') {
    const args = [
      '-p',
      input.prompt,
      '--bare',
      '--strict-mcp-config',
      '--disable-slash-commands',
      '--setting-sources',
      'project',
      '--append-system-prompt-file',
      input.workerSystemPromptPath,
      '--permission-mode',
      'dontAsk',
      '--allowedTools',
      input.settings.permissions.allow.join(' '),
      '--effort',
      input.laneProfile.effort,
      '--max-turns',
      String(input.laneProfile.maxTurns),
      '--output-format',
      'stream-json',
      '--verbose',
      '--model',
      input.settings.model,
    ];
    return {
      command: 'claude',
      args,
      env: { ...baseEnv, ...(input.settings.env ?? {}) },
      cwd: input.slot.path,
      timeoutMs: input.laneProfile.timeoutMinutes * 60_000,
    };
  }

  const args = [
    '-p',
    input.prompt,
    '--permission-mode',
    'dontAsk',
    '--max-turns',
    String(input.laneProfile.maxTurns),
    '--max-budget-usd',
    String(input.laneProfile.maxBudgetUsd),
    '--output-format',
    'stream-json',
    '--verbose',
    '--model',
    input.model,
  ];
  return {
    command: 'claude',
    args,
    env: baseEnv,
    cwd: input.slot.path,
    timeoutMs: input.laneProfile.timeoutMinutes * 60_000,
  };
}

// ── LM Studio readiness check (Phase 1 spike 1.6) ─────────────────────────────

interface LmStudioModelsResponse {
  data?: Array<{ id: string; state: string }>;
}

function isLmStudioModelsResponse(value: unknown): value is LmStudioModelsResponse {
  return typeof value === 'object' && value !== null;
}

/**
 * Verifies the local lane's configured model is loaded, per Phase 1 spike 1.6's confirmed shape:
 * `GET /api/v0/models` returns `data[].{id, state}`, and the loaded model shows
 * `"state":"loaded"`. `fetchImpl` is injected so tests never hit a real LM Studio server.
 */
export async function checkLocalModelLoaded(fetchImpl: typeof fetch, baseUrl: string, model: string): Promise<boolean> {
  const response = await fetchImpl(`${baseUrl}/api/v0/models`);
  if (!response.ok) {
    return false;
  }
  const body: unknown = await response.json();
  if (!isLmStudioModelsResponse(body)) {
    return false;
  }
  return (body.data ?? []).some((entry) => entry.id === model && entry.state === 'loaded');
}

// ── Per-attempt injector cache reset (Phase 1 spike 1.3 finding) ──────────────

/**
 * `business-rules-injector.ts` writes `.claude/.cache/br-injected.json`, a running set of
 * already-injected rule ids that persists across invocations outside a real session (no
 * SessionStart hook to wipe it in a dispatched worker). Without resetting it before each dispatch
 * attempt, a rule injected for a previous task on this slot silently fails to surface again.
 */
export function resetInjectorCache(slotDir: string): void {
  const cacheFile = path.join(slotDir, '.claude', '.cache', 'br-injected.json');
  if (fs.existsSync(cacheFile)) {
    fs.rmSync(cacheFile);
  }
}
