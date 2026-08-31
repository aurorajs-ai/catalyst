/**
 * Behavior contract for the pure core of `check-required-setup.ts` — runs against
 * the REAL exported functions (no re-implementation).
 *
 * Runner: Node's built-in test runner through `tsx` — same pattern as
 * `instructions-loaded-log.test.ts`. Invoke via `pnpm test:hooks`.
 *
 * What is worth testing here: the hook has two independent checks (plugins enabled,
 * output style active) and ONE report. The failure mode that matters is a silent
 * false green — the report says nothing while a requirement is unmet — so every case
 * below pins either "reports" or "stays silent".
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  REQUIRED,
  REQUIRED_CLI,
  REQUIRED_OUTPUT_STYLE,
  buildReport,
  findMissingPlugins,
  resolveOutputStyle,
} from './check-required-setup.ts';

const ALL_ENABLED = REQUIRED.map((r) => ({ id: r.id, enabled: true }));

describe('REQUIRED', () => {
  it('includes the ste100 plugin that provides the required output style', () => {
    assert.ok(REQUIRED.some((r) => r.id === 'ste100@codely'));
  });

  it('pins the output style id as `<plugin>:<style name>`', () => {
    assert.equal(REQUIRED_OUTPUT_STYLE, 'ste100:ASD-STE100');
  });
});

describe('findMissingPlugins', () => {
  it('returns nothing when every required plugin is enabled', () => {
    assert.deepEqual(findMissingPlugins(ALL_ENABLED), []);
  });

  it('reports a plugin that is installed but disabled', () => {
    const plugins = ALL_ENABLED.map((p) =>
      p.id === 'ste100@codely' ? { ...p, enabled: false } : p,
    );
    assert.deepEqual(
      findMissingPlugins(plugins).map((m) => m.id),
      ['ste100@codely'],
    );
  });

  it('reports a plugin that is absent from the list', () => {
    const plugins = ALL_ENABLED.filter((p) => p.id !== 'ste100@codely');
    assert.deepEqual(
      findMissingPlugins(plugins).map((m) => m.id),
      ['ste100@codely'],
    );
  });

  it('accepts a plugin enabled in ONE scope when the same id appears twice', () => {
    // `claude plugins list --json` emits one entry per scope (user + project).
    const plugins = [...ALL_ENABLED, { id: 'ste100@codely', enabled: false }];
    assert.deepEqual(findMissingPlugins(plugins), []);
  });

  it('ignores entries with no id', () => {
    assert.deepEqual(findMissingPlugins([...ALL_ENABLED, { enabled: true }]), []);
  });
});

describe('resolveOutputStyle', () => {
  it('reads the value from a settings file', () => {
    assert.equal(
      resolveOutputStyle([JSON.stringify({ outputStyle: 'ste100:ASD-STE100' })]),
      'ste100:ASD-STE100',
    );
  });

  it('gives the first source precedence over the later ones', () => {
    // Sources arrive highest-precedence first: managed → local → project → user.
    const style = resolveOutputStyle([
      JSON.stringify({ outputStyle: 'ste100:ASD-STE100' }),
      JSON.stringify({ outputStyle: 'default' }),
    ]);
    assert.equal(style, 'ste100:ASD-STE100');
  });

  it('falls through a source that does not declare the key', () => {
    const style = resolveOutputStyle([
      JSON.stringify({ hooks: {} }),
      JSON.stringify({ outputStyle: 'ste100:ASD-STE100' }),
    ]);
    assert.equal(style, 'ste100:ASD-STE100');
  });

  it('falls through an unparseable source instead of failing', () => {
    const style = resolveOutputStyle([
      '{ this is not json',
      JSON.stringify({ outputStyle: 'ste100:ASD-STE100' }),
    ]);
    assert.equal(style, 'ste100:ASD-STE100');
  });

  it('returns null when no source declares the key', () => {
    assert.equal(resolveOutputStyle([JSON.stringify({}), '']), null);
  });

  it('ignores a non-string value', () => {
    assert.equal(resolveOutputStyle([JSON.stringify({ outputStyle: 42 })]), null);
  });
});

describe('buildReport', () => {
  it('stays silent when the plugins are enabled and the style is active', () => {
    assert.equal(buildReport([], REQUIRED_OUTPUT_STYLE, true), null);
  });

  it('reports a missing plugin with its install command', () => {
    const report = buildReport(
      [{ id: 'superpowers@claude-plugins-official', why: 'skills base + TDD' }],
      REQUIRED_OUTPUT_STYLE,
      true,
    );
    assert.ok(report);
    assert.match(report.systemMessage, /superpowers@claude-plugins-official/);
    assert.match(report.systemMessage, /claude plugin install superpowers@claude-plugins-official/);
    assert.match(report.additionalContext, /superpowers@claude-plugins-official/);
  });

  it('adds the marketplace note only for a plugin outside the official marketplace', () => {
    const custom = buildReport(
      [{ id: 'ste100@codely', why: 'output style', marketplace: 'CodelyTV/agent-harness' }],
      REQUIRED_OUTPUT_STYLE,
      true,
    );
    assert.match(custom!.systemMessage, /marketplace add CodelyTV\/agent-harness/);

    const official = buildReport(
      [{ id: 'code-review@claude-plugins-official', why: 'Quality Gate' }],
      REQUIRED_OUTPUT_STYLE,
      true,
    );
    assert.doesNotMatch(official!.systemMessage, /marketplace add/);
  });

  it('reports a different output style, quoting the active one', () => {
    const report = buildReport([], 'default', true);
    assert.ok(report);
    assert.match(report.systemMessage, /ste100:ASD-STE100/);
    assert.match(report.systemMessage, /default/);
    assert.match(report.additionalContext, /ste100:ASD-STE100/);
  });

  it('reports an absent output style', () => {
    const report = buildReport([], null, true);
    assert.ok(report);
    assert.match(report.systemMessage, /ste100:ASD-STE100/);
  });

  it('reports both problems in one message', () => {
    const report = buildReport([{ id: 'ste100@codely', why: 'output style' }], null, true);
    assert.ok(report);
    assert.match(report.systemMessage, /ste100@codely/);
    assert.match(report.systemMessage, /ste100:ASD-STE100/);
  });

  it('reports an absent openspec CLI with its install command', () => {
    const report = buildReport([], REQUIRED_OUTPUT_STYLE, false);
    assert.ok(report);
    assert.match(report.systemMessage, /openspec/);
    assert.match(report.systemMessage, new RegExp(REQUIRED_CLI.install));
    assert.match(report.additionalContext, /openspec/);
    assert.match(report.additionalContext, new RegExp(REQUIRED_CLI.install));
  });

  it('reports the three problems in one message', () => {
    const report = buildReport([{ id: 'ste100@codely', why: 'output style' }], null, false);
    assert.ok(report);
    assert.match(report.systemMessage, /ste100@codely/);
    assert.match(report.systemMessage, /ste100:ASD-STE100/);
    assert.match(report.systemMessage, /openspec/);
  });
});
