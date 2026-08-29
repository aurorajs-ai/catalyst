/**
 * Behavior contract for the `PreToolUse` hook `business-rules-injector.ts` —
 * injects the business rules that GOVERN the file about to be
 * Write/Edit/MultiEdit'd, selected by PATH (via the shared `rulesByPath`
 * glob matcher), never by prompt text. NEVER blocks: any internal error or
 * "no matches" degrades to a silent exit 0.
 *
 * Runner: Node's built-in test runner through `tsx`, same subprocess pattern
 * as `.claude/hooks/inject-prompt-context.test.ts` and
 * `.claude/hooks/stop-completion-guard.test.ts`. Invoke via
 * `npx tsx --test .claude/hooks/business-rules-injector.test.ts`.
 *
 * Two testing strategies:
 *   - `selectRulesToInject` / `extractEnunciado` (pure logic: dedupe, cap-at-3,
 *     blocking-first ordering, statement extraction): called directly.
 *   - Full hook behavior (path matching, session dedupe persistence, the exact
 *     stdout JSON envelope): spawned as a REAL subprocess against an isolated
 *     fixture repo root (its own `cliter/business-rules-index.json` and rule
 *     `.md` files — never the real catalog).
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';

import { extractEnunciado, selectRulesToInject } from './business-rules-injector.ts';
import type { IndexedRule } from '../../scripts/_catalog-runtime/types.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HOOK_PATH = join(__dirname, 'business-rules-injector.ts');

function makeRule(overrides: Partial<IndexedRule> & { id: string }): IndexedRule {
  return {
    id: overrides.id,
    title: overrides.title ?? `Title for ${overrides.id}`,
    filePath: overrides.filePath ?? 'cliter/fixture-bc/business-rules/fixture-agg.md',
    bounded_contexts: overrides.bounded_contexts ?? ['fixture-bc'],
    aggregates: overrides.aggregates ?? ['fixture-bc/fixture-agg'],
    paths: overrides.paths ?? ['backend/src/@app/fixture-bc/**'],
    keywords: overrides.keywords ?? [],
    state: overrides.state ?? 'active',
    severity: overrides.severity ?? 'informational',
    last_updated: overrides.last_updated ?? '2026-01-01',
  };
}

describe('extractEnunciado (pure)', () => {
  it('extracts the paragraph between "### Enunciado" and the next "### " heading', () => {
    const section = [
      '## BR-X-Y-001 — Título',
      '',
      '| Campo | Valor |',
      '| ----- | ----- |',
      '| Estado | `active` |',
      '',
      '### Enunciado',
      '',
      'Esta es la frase que describe la regla.',
      '',
      '### Casos exhaustivos',
      '',
      '| # | Resultado |',
    ].join('\n');
    assert.equal(extractEnunciado(section), 'Esta es la frase que describe la regla.');
  });

  it('extracts to end of section when Enunciado is the last heading', () => {
    const section = '## BR-X-Y-002 — Título\n\n### Enunciado\n\nÚltima sección, sin nada después.';
    assert.equal(extractEnunciado(section), 'Última sección, sin nada después.');
  });

  it('returns an empty string when there is no "### Enunciado" heading', () => {
    const section = '## BR-X-Y-003 — Título\n\n### Casos exhaustivos\n\n| # | R |';
    assert.equal(extractEnunciado(section), '');
  });
});

describe('selectRulesToInject (pure)', () => {
  it('excludes derogated rules', () => {
    const rules = [makeRule({ id: 'BR-A-1', state: 'derogated' }), makeRule({ id: 'BR-A-2', state: 'active' })];
    const selected = selectRulesToInject(rules, new Set());
    assert.deepEqual(selected.map((r) => r.id), ['BR-A-2']);
  });

  it('excludes rules already injected this session', () => {
    const rules = [makeRule({ id: 'BR-A-1' }), makeRule({ id: 'BR-A-2' })];
    const selected = selectRulesToInject(rules, new Set(['BR-A-1']));
    assert.deepEqual(selected.map((r) => r.id), ['BR-A-2']);
  });

  it('orders blocking severity before informational', () => {
    const rules = [
      makeRule({ id: 'BR-A-1', severity: 'informational' }),
      makeRule({ id: 'BR-A-2', severity: 'blocking' }),
    ];
    const selected = selectRulesToInject(rules, new Set());
    assert.deepEqual(selected.map((r) => r.id), ['BR-A-2', 'BR-A-1']);
  });

  it('caps at the 3 most relevant, blocking first then id order', () => {
    const rules = [
      makeRule({ id: 'BR-INJ-001', severity: 'informational' }),
      makeRule({ id: 'BR-INJ-002', severity: 'blocking' }),
      makeRule({ id: 'BR-INJ-003', severity: 'blocking' }),
      makeRule({ id: 'BR-INJ-004', severity: 'informational' }),
    ];
    const selected = selectRulesToInject(rules, new Set());
    assert.deepEqual(selected.map((r) => r.id), ['BR-INJ-002', 'BR-INJ-003', 'BR-INJ-001']);
  });

  it('returns an empty array when everything is derogated or already injected', () => {
    const rules = [makeRule({ id: 'BR-A-1', state: 'derogated' }), makeRule({ id: 'BR-A-2' })];
    const selected = selectRulesToInject(rules, new Set(['BR-A-2']));
    assert.deepEqual(selected, []);
  });
});

describe('full hook subprocess', () => {
  let root: string;

  function writeFixtures(): void {
    writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');

    const bcDir = join(root, 'cliter', 'fixture-bc', 'business-rules');
    mkdirSync(bcDir, { recursive: true });
    writeFileSync(
      join(bcDir, 'fixture-agg.md'),
      [
        '## BR-INJ-001 — Regla informativa uno',
        '',
        '| Campo | Valor |',
        '| ----- | ----- |',
        '| Estado | `active` |',
        '',
        '### Enunciado',
        '',
        'Enunciado de la regla informativa uno.',
        '',
        '### Casos exhaustivos',
        '',
        '| # | Resultado |',
        '| - | --------- |',
        '| 1 | ok        |',
        '',
        '## BR-INJ-002 — Regla bloqueante dos',
        '',
        '| Campo | Valor |',
        '| ----- | ----- |',
        '| Estado | `active` |',
        '',
        '### Enunciado',
        '',
        'Enunciado de la regla bloqueante dos.',
        '',
        '### Casos exhaustivos',
        '',
        '| # | Resultado |',
        '| - | --------- |',
        '| 1 | ok        |',
        '',
        '## BR-INJ-003 — Regla bloqueante tres',
        '',
        '| Campo | Valor |',
        '| ----- | ----- |',
        '| Estado | `active` |',
        '',
        '### Enunciado',
        '',
        'Enunciado de la regla bloqueante tres.',
        '',
        '### Casos exhaustivos',
        '',
        '| # | Resultado |',
        '| - | --------- |',
        '| 1 | ok        |',
        '',
        '## BR-INJ-004 — Regla informativa cuatro',
        '',
        '| Campo | Valor |',
        '| ----- | ----- |',
        '| Estado | `active` |',
        '',
        '### Enunciado',
        '',
        'Enunciado de la regla informativa cuatro.',
        '',
        '### Casos exhaustivos',
        '',
        '| # | Resultado |',
        '| - | --------- |',
        '| 1 | ok        |',
        '',
        // A SEPARATE bounded context with only 2 governing rules — used by the
        // dedupe test, which needs a set small enough that a single run injects
        // EVERY governing rule (so a follow-up run truly has nothing new left).
        '## BR-DEDUP-001 — Regla dedupe uno',
        '',
        '| Campo | Valor |',
        '| ----- | ----- |',
        '| Estado | `active` |',
        '',
        '### Enunciado',
        '',
        'Enunciado de la regla dedupe uno.',
        '',
        '### Casos exhaustivos',
        '',
        '| # | Resultado |',
        '| - | --------- |',
        '| 1 | ok        |',
        '',
        '## BR-DEDUP-002 — Regla dedupe dos',
        '',
        '| Campo | Valor |',
        '| ----- | ----- |',
        '| Estado | `active` |',
        '',
        '### Enunciado',
        '',
        'Enunciado de la regla dedupe dos.',
        '',
        '### Casos exhaustivos',
        '',
        '| # | Resultado |',
        '| - | --------- |',
        '| 1 | ok        |',
        '',
      ].join('\n'),
      'utf-8',
    );

    const filePath = 'cliter/fixture-bc/business-rules/fixture-agg.md';
    const rule = (id: string, severity: 'blocking' | 'informational', paths: string[]) => ({
      id,
      title: `Título ${id}`,
      filePath,
      bounded_contexts: ['fixture-bc'],
      aggregates: ['fixture-bc/fixture-agg'],
      paths,
      keywords: [],
      state: 'active',
      severity,
      last_updated: '2026-01-01',
    });

    const index = {
      generatedAt: new Date().toISOString(),
      totalFiles: 1,
      totalRules: 6,
      activeRules: 6,
      derogatedRules: 0,
      proposedRules: 0,
      byId: {
        'BR-INJ-001': rule('BR-INJ-001', 'informational', ['backend/src/@app/fixture-bc/**']),
        'BR-INJ-002': rule('BR-INJ-002', 'blocking', ['backend/src/@app/fixture-bc/**']),
        'BR-INJ-003': rule('BR-INJ-003', 'blocking', ['backend/src/@app/fixture-bc/**']),
        'BR-INJ-004': rule('BR-INJ-004', 'informational', ['backend/src/@app/fixture-bc/**']),
        'BR-DEDUP-001': rule('BR-DEDUP-001', 'informational', ['backend/src/@app/dedupe-bc/**']),
        'BR-DEDUP-002': rule('BR-DEDUP-002', 'informational', ['backend/src/@app/dedupe-bc/**']),
      },
      byBoundedContext: {
        'fixture-bc': ['BR-INJ-001', 'BR-INJ-002', 'BR-INJ-003', 'BR-INJ-004'],
      },
      byAggregate: {
        'fixture-bc/fixture-agg': ['BR-INJ-001', 'BR-INJ-002', 'BR-INJ-003', 'BR-INJ-004'],
      },
      byKeyword: {},
      byPath: [
        {
          pattern: 'backend/src/@app/fixture-bc/**',
          ruleIds: ['BR-INJ-001', 'BR-INJ-002', 'BR-INJ-003', 'BR-INJ-004'],
        },
        {
          pattern: 'backend/src/@app/dedupe-bc/**',
          ruleIds: ['BR-DEDUP-001', 'BR-DEDUP-002'],
        },
      ],
    };
    mkdirSync(join(root, 'cliter'), { recursive: true });
    writeFileSync(join(root, 'cliter', 'business-rules-index.json'), JSON.stringify(index), 'utf-8');
  }

  function runHook(toolInput: { file_path?: string }, toolName = 'Edit') {
    const result = spawnSync('npx', ['tsx', HOOK_PATH], {
      input: JSON.stringify({ tool_name: toolName, tool_input: toolInput, cwd: root }),
      cwd: root,
      encoding: 'utf-8',
    });
    return { status: result.status, stdout: result.stdout, stderr: result.stderr };
  }

  const GOVERNED_PATH = 'backend/src/@app/fixture-bc/foo/foo.handler.ts';
  const injectedIdsPath = () => join(root, '.claude', '.cache', 'br-injected.json');

  before(() => {
    root = mkdtempSync(join(tmpdir(), 'br-injector-'));
    writeFixtures();
  });

  after(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('matches rules by PATH and emits the exact PreToolUse JSON envelope, capped at 3 (blocking first)', () => {
    const { status, stdout } = runHook({ file_path: join(root, GOVERNED_PATH) });
    assert.equal(status, 0);
    const payload = JSON.parse(stdout) as {
      hookSpecificOutput: { hookEventName: string; additionalContext: string };
    };
    assert.deepEqual(Object.keys(payload), ['hookSpecificOutput']);
    assert.deepEqual(Object.keys(payload.hookSpecificOutput), ['hookEventName', 'additionalContext']);
    assert.equal(payload.hookSpecificOutput.hookEventName, 'PreToolUse');
    const ctx = payload.hookSpecificOutput.additionalContext;
    assert.match(ctx, /BR-INJ-002/);
    assert.match(ctx, /BR-INJ-003/);
    // exactly one of the two informational rules fills the 3rd slot
    const hasOnlyOneInfo = ctx.includes('BR-INJ-001') !== ctx.includes('BR-INJ-004');
    assert.ok(hasOnlyOneInfo, `expected exactly one informational rule in: ${ctx}`);
    assert.doesNotMatch(ctx, /BR-INJ-001.*BR-INJ-004|BR-INJ-004.*BR-INJ-001/s);
  });

  it('dedupes across invocations — a second edit to the same file injects nothing new', () => {
    // Self-priming: this test's own first run establishes the injected-ids
    // cache — it must pass in isolation and regardless of test order, not
    // depend on a previous `it` having run the hook first.
    const DEDUPE_PATH = 'backend/src/@app/dedupe-bc/bar/bar.handler.ts';

    const first = runHook({ file_path: join(root, DEDUPE_PATH) });
    assert.equal(first.status, 0);
    const firstPayload = JSON.parse(first.stdout) as {
      hookSpecificOutput: { additionalContext: string };
    };
    assert.match(firstPayload.hookSpecificOutput.additionalContext, /BR-DEDUP-001/);
    assert.match(firstPayload.hookSpecificOutput.additionalContext, /BR-DEDUP-002/);
    assert.ok(existsSync(injectedIdsPath()), 'expected the injected-ids cache to exist after the first run');

    const second = runHook({ file_path: join(root, DEDUPE_PATH) });
    assert.equal(second.status, 0);
    assert.equal(second.stdout.trim(), '', 'both governing rules were already injected — expect silent exit');
  });

  it('never blocks on a non-matching path — silent exit, no output', () => {
    const { status, stdout } = runHook({
      file_path: join(root, 'backend/src/@app/some-other-bc/thing.ts'),
    });
    assert.equal(status, 0);
    assert.equal(stdout.trim(), '');
  });

  it('never blocks when the business-rules index is absent', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'br-injector-no-index-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({
          tool_name: 'Write',
          tool_input: { file_path: join(isolated, 'backend/src/@app/fixture-bc/foo.ts') },
          cwd: isolated,
        }),
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trim(), '');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('never blocks on malformed stdin', () => {
    const result = spawnSync('npx', ['tsx', HOOK_PATH], {
      input: '{ not json',
      cwd: root,
      encoding: 'utf-8',
    });
    assert.equal(result.status, 0);
    assert.equal(result.stdout.trim(), '');
  });

  it('ignores tool names outside Write/Edit/MultiEdit', () => {
    const { status, stdout } = runHook({ file_path: join(root, GOVERNED_PATH) }, 'Bash');
    assert.equal(status, 0);
    assert.equal(stdout.trim(), '');
  });
});
