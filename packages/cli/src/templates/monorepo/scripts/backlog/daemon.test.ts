/**
 * TDD spec for `scripts/backlog/daemon.ts` (`pnpm backlog:daemon`).
 *
 * Runner: `node --import tsx --test scripts/backlog/daemon.test.ts`
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "One command installs one dispatcher daemon
 * per repository". Every effect (files, `plutil`, `launchctl`, the PATH lookup) is injected and
 * recorded, so no test touches `~/Library/LaunchAgents` or the real launchd. The measurement with
 * two real repositories and N loaded agents is task 9.3, not this suite.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  agentLabelFor,
  renderPlist,
  runDaemon,
  type DaemonEffects,
} from './daemon.js';
import type { Developer, IdentityLoad, TeamLoad } from './team.js';

const MAIN = '/Users/dev/Projects/Aurora_Catalyst';
const LABEL = 'dev.aurora.backlog-dispatch.aurora-catalyst';
const AGENTS = '/Users/dev/Library/LaunchAgents';
const PLIST = `${AGENTS}/${LABEL}.plist`;
const TEMP = '/tmp/daemon-render.plist';

const TEMPLATE = [
  '<plist><dict>',
  '<!-- markers: __LABEL__ __NODE_BIN__ __REPO_ROOT__ __PATH__ -->',
  '<key>Label</key><string>__LABEL__</string>',
  '<key>ProgramArguments</key><string>__NODE_BIN__/npx tsx</string>',
  '<key>WorkingDirectory</key><string>__REPO_ROOT__</string>',
  '<key>PATH</key><string>__PATH__</string>',
  '</dict></plist>',
].join('\n');

const ROSTER: Developer[] = [{ id: 'ana', name: 'Ana', email: 'ana@example.com' }];

interface Overrides {
  team?: TeamLoad;
  identity?: IdentityLoad;
  template?: string;
  files?: Record<string, string>;
  binaries?: Record<string, string | null>;
  boardCliVersion?: string;
  plutil?: { ok: boolean; output: string };
  launchctl?: (args: string[]) => { status: number; output: string };
}

function fake(overrides: Overrides = {}) {
  const calls: string[] = [];
  const files: Record<string, string> = { ...(overrides.files ?? {}) };
  const out: string[] = [];
  const err: string[] = [];
  const binaries: Record<string, string | null> = {
    npx: '/node/bin/npx',
    pnpm: '/pnpm/bin/pnpm',
    backlog: '/node/bin/backlog',
    claude: '/claude/bin/claude',
    gh: '/opt/homebrew/bin/gh',
    openspec: '/pnpm/bin/openspec',
    catalyst: '/pnpm/bin/catalyst',
    ...overrides.binaries,
  };
  const fx: DaemonEffects = {
    mainCheckoutPath: MAIN,
    agentsDir: AGENTS,
    uid: 501,
    tempPlistPath: TEMP,
    loadTeam: () => overrides.team ?? { ok: true, developers: ROSTER },
    readIdentity: () => overrides.identity ?? { ok: true, id: 'ana' },
    writeIdentity: (id) => calls.push(`writeIdentity(${id})`),
    readTemplate: () => overrides.template ?? TEMPLATE,
    locateBinary: (name) => binaries[name] ?? null,
    boardCliVersion: () => overrides.boardCliVersion ?? '2.1.0',
    readFile: (p) => files[p] ?? null,
    writeFile: (p, text) => {
      calls.push(`writeFile(${p})`);
      files[p] = text;
    },
    moveFile: (from, to) => {
      calls.push(`moveFile(${from} -> ${to})`);
      files[to] = files[from];
      delete files[from];
    },
    removeFile: (p) => {
      calls.push(`removeFile(${p})`);
      delete files[p];
    },
    plutilLint: (p) => {
      calls.push(`plutil(${p})`);
      return overrides.plutil ?? { ok: true, output: 'OK' };
    },
    launchctl: (args) => {
      calls.push(`launchctl ${args.join(' ')}`);
      return overrides.launchctl?.(args) ?? { status: 0, output: '' };
    },
    log: (line) => out.push(line),
    error: (line) => err.push(line),
  };
  return { fx, calls, files, out, err };
}

describe('agentLabelFor', () => {
  it('suffixes the label with the lowercased basename of the main checkout', () => {
    assert.equal(agentLabelFor('/Users/dev/Projects/Aurora_Catalyst'), LABEL);
  });

  it('replaces every character outside [a-z0-9-] with a dash', () => {
    assert.equal(
      agentLabelFor('/x/My App.v2 (copy)'),
      'dev.aurora.backlog-dispatch.my-app-v2--copy-',
    );
  });

  it('gives two repositories with different names different labels', () => {
    assert.notEqual(agentLabelFor('/a/shop-front'), agentLabelFor('/a/shop-back'));
  });
});

describe('renderPlist', () => {
  const values = { label: LABEL, nodeBin: '/node/bin', repoRoot: MAIN, path: '/node/bin:/usr/bin' };

  it('replaces every occurrence of the four markers', () => {
    const rendered = renderPlist(TEMPLATE, values);

    assert.ok(!/__[A-Z_]+__/.test(rendered));
    assert.match(rendered, /<key>Label<\/key><string>dev\.aurora\.backlog-dispatch\.aurora-catalyst</);
    assert.match(rendered, /<key>WorkingDirectory<\/key><string>\/Users\/dev\/Projects\/Aurora_Catalyst</);
    assert.match(rendered, /\/node\/bin\/npx tsx/);
    assert.match(rendered, /<string>\/node\/bin:\/usr\/bin</);
  });

  it('inserts a value literally, even one that looks like a replacement pattern', () => {
    const rendered = renderPlist(TEMPLATE, { ...values, repoRoot: '/Users/a$&b' });

    assert.match(rendered, /\/Users\/a\$&b/);
  });
});

describe('install', () => {
  it('refuses an id the roster does not carry, naming it, and writes nothing', () => {
    const { fx, calls, err } = fake();

    const code = runDaemon(['install', '--assignee', '@zoe'], fx);

    assert.equal(code, 1);
    assert.match(err.join('\n'), /zoe/);
    assert.deepEqual(calls, [], 'no identity, no plist, no launchctl');
  });

  it('refuses an assignee given without the @ prefix', () => {
    const { fx, calls } = fake();

    assert.equal(runDaemon(['install', '--assignee', 'ana'], fx), 2);
    assert.deepEqual(calls, []);
  });

  it('refuses a missing --assignee with the usage', () => {
    const { fx, err } = fake();

    assert.equal(runDaemon(['install'], fx), 2);
    assert.match(err.join('\n'), /--assignee @<id>/);
  });

  it('refuses an invalid roster with its cause and writes nothing', () => {
    const { fx, calls, err } = fake({ team: { ok: false, reason: 'entry "ana" has the key "token"' } });

    assert.equal(runDaemon(['install', '--assignee', '@ana'], fx), 1);
    assert.match(err.join('\n'), /token/);
    assert.deepEqual(calls, []);
  });

  it('writes the bare id as the identity', () => {
    const { fx, calls } = fake();

    runDaemon(['install', '--assignee', '@ana'], fx);

    assert.ok(calls.includes('writeIdentity(ana)'));
  });

  it('installs a plist with the four markers filled from this repository', () => {
    const { fx, files } = fake();

    const code = runDaemon(['install', '--assignee', '@ana'], fx);

    assert.equal(code, 0);
    const installed = files[PLIST];
    assert.ok(installed, 'the plist is in place');
    assert.ok(!/__[A-Z_]+__/.test(installed));
    assert.match(installed, new RegExp(`<string>${LABEL}</string>`));
    assert.match(installed, new RegExp(`<key>WorkingDirectory</key><string>${MAIN}</string>`));
    assert.match(installed, /<string>\/node\/bin\/npx tsx</);
    assert.match(installed, /\/node\/bin:\/pnpm\/bin:\/claude\/bin:\/opt\/homebrew\/bin:\/usr\/bin:\/bin:\/usr\/sbin:\/sbin</);
  });

  it('lints the rendered file before moving it into place, and bootout precedes bootstrap', () => {
    const { fx, calls } = fake();

    runDaemon(['install', '--assignee', '@ana'], fx);

    const order = calls.filter((c) => /^(plutil|moveFile|launchctl)/.test(c));
    assert.deepEqual(order, [
      `plutil(${TEMP})`,
      `moveFile(${TEMP} -> ${PLIST})`,
      `launchctl bootout gui/501/${LABEL}`,
      `launchctl bootstrap gui/501 ${PLIST}`,
    ]);
  });

  it('never loads an agent that fails plutil, and never puts it in place', () => {
    const { fx, calls, files, err } = fake({ plutil: { ok: false, output: 'XML parse error' } });

    const code = runDaemon(['install', '--assignee', '@ana'], fx);

    assert.equal(code, 1);
    assert.match(err.join('\n'), /XML parse error/);
    assert.ok(!calls.some((c) => c.startsWith('launchctl')));
    assert.equal(files[PLIST], undefined);
  });

  it('never loads an agent with a marker left in it', () => {
    const { fx, calls, err } = fake({ template: `${TEMPLATE}\n<string>__UNKNOWN__</string>` });

    const code = runDaemon(['install', '--assignee', '@ana'], fx);

    assert.equal(code, 1);
    assert.match(err.join('\n'), /__UNKNOWN__/);
    assert.ok(!calls.some((c) => c.startsWith('launchctl')));
  });

  it('names the binary it cannot find instead of writing a bogus PATH', () => {
    const { fx, calls, err } = fake({ binaries: { openspec: null } });

    const code = runDaemon(['install', '--assignee', '@ana'], fx);

    assert.equal(code, 1);
    assert.match(err.join('\n'), /openspec/);
    assert.ok(!calls.some((c) => c.startsWith('launchctl')));
  });

  it('refuses a board CLI the dispatcher does not support', () => {
    const { fx, calls, err } = fake({ boardCliVersion: '1.57.4' });

    const code = runDaemon(['install', '--assignee', '@ana'], fx);

    assert.equal(code, 1);
    assert.match(err.join('\n'), /1\.57\.4/);
    assert.ok(!calls.some((c) => c.startsWith('launchctl') || c.startsWith('moveFile')));
  });

  it('refuses to overwrite the agent of another repository with the same basename', () => {
    const { fx, calls, err } = fake({
      files: {
        [PLIST]: '<key>WorkingDirectory</key>\n\t<string>/Users/dev/Other/Aurora_Catalyst</string>',
      },
    });

    const code = runDaemon(['install', '--assignee', '@ana'], fx);

    assert.equal(code, 1);
    assert.match(err.join('\n'), /\/Users\/dev\/Other\/Aurora_Catalyst/);
    assert.ok(!calls.some((c) => c.startsWith('moveFile') || c.startsWith('launchctl')));
  });

  it('tolerates a bootout that finds nothing loaded, then bootstraps', () => {
    const { fx, calls } = fake({
      launchctl: (args) =>
        args[0] === 'bootout'
          ? { status: 3, output: 'Boot-out failed: 3: No such process' }
          : { status: 0, output: '' },
    });

    assert.equal(runDaemon(['install', '--assignee', '@ana'], fx), 0);
    assert.ok(calls.some((c) => c.startsWith('launchctl bootstrap')));
  });

  it('stops on any other bootout failure without bootstrapping', () => {
    const { fx, calls, err } = fake({
      launchctl: (args) =>
        args[0] === 'bootout' ? { status: 5, output: 'Boot-out failed: 5: Input/output error' } : { status: 0, output: '' },
    });

    assert.equal(runDaemon(['install', '--assignee', '@ana'], fx), 1);
    assert.match(err.join('\n'), /Input\/output error/);
    assert.ok(!calls.some((c) => c.startsWith('launchctl bootstrap')));
  });

  it('reports a bootstrap failure with launchctl\'s output', () => {
    const { fx, err } = fake({
      launchctl: (args) =>
        args[0] === 'bootstrap' ? { status: 5, output: 'Bootstrap failed: 5: Input/output error' } : { status: 0, output: '' },
    });

    assert.equal(runDaemon(['install', '--assignee', '@ana'], fx), 1);
    assert.match(err.join('\n'), /Bootstrap failed/);
  });

  it('is idempotent: a second install over its own agent reloads it from the current template', () => {
    const { fx, files, calls } = fake();
    runDaemon(['install', '--assignee', '@ana'], fx);
    const first = files[PLIST];

    const code = runDaemon(['install', '--assignee', '@ana'], fx);

    assert.equal(code, 0);
    assert.equal(files[PLIST], first);
    assert.equal(calls.filter((c) => c.startsWith('launchctl bootstrap')).length, 2);
    assert.equal(calls.filter((c) => c.startsWith('launchctl bootout')).length, 2);
  });
});

describe('status', () => {
  const INSTALLED = `<key>WorkingDirectory</key>\n\t<string>${MAIN}</string>`;

  it('prints the identity, the label, whether it is loaded and the working directory', () => {
    const { fx, out } = fake({ files: { [PLIST]: INSTALLED } });

    const code = runDaemon(['status'], fx);

    const text = out.join('\n');
    assert.equal(code, 0);
    assert.match(text, /identity: ana/);
    assert.match(text, new RegExp(`label: ${LABEL}`));
    assert.match(text, /loaded: yes/);
    assert.match(text, new RegExp(`working directory: ${MAIN}`));
  });

  it('says not loaded when launchctl does not know the agent', () => {
    const { fx, out } = fake({
      files: { [PLIST]: INSTALLED },
      launchctl: () => ({ status: 113, output: 'Could not find service' }),
    });

    runDaemon(['status'], fx);

    assert.match(out.join('\n'), /loaded: no/);
  });

  it('reports a missing identity and no installed agent without failing', () => {
    const { fx, out } = fake({
      identity: { ok: false, cause: 'missing', reason: 'this machine has no identity' },
      launchctl: () => ({ status: 113, output: '' }),
    });

    const code = runDaemon(['status'], fx);

    const text = out.join('\n');
    assert.equal(code, 0);
    assert.match(text, /identity: none \(this machine has no identity\)/);
    assert.match(text, /working directory: none/);
  });

  it('reads the identity against the roster, so an unknown id shows as the error it is', () => {
    const { fx, out } = fake({
      identity: { ok: false, cause: 'unknown', reason: 'the identity "zoe" is not in .backlog/team.yaml' },
    });

    runDaemon(['status'], fx);

    assert.match(out.join('\n'), /zoe/);
  });
});

describe('uninstall', () => {
  const INSTALLED = `<key>WorkingDirectory</key>\n\t<string>${MAIN}</string>`;

  it("unloads this repository's agent and removes its plist, never the identity", () => {
    const { fx, calls, files } = fake({ files: { [PLIST]: INSTALLED } });

    const code = runDaemon(['uninstall'], fx);

    assert.equal(code, 0);
    assert.deepEqual(
      calls.filter((c) => /^(launchctl|removeFile)/.test(c)),
      [`launchctl bootout gui/501/${LABEL}`, `removeFile(${PLIST})`],
    );
    assert.equal(files[PLIST], undefined);
    assert.ok(!calls.some((c) => c.includes('assignee')), 'the identity file stays');
  });

  it('leaves the agent of another repository with the same basename alone', () => {
    const { fx, calls, err } = fake({
      files: { [PLIST]: '<key>WorkingDirectory</key>\n\t<string>/Users/dev/Other/Aurora_Catalyst</string>' },
    });

    const code = runDaemon(['uninstall'], fx);

    assert.equal(code, 1);
    assert.match(err.join('\n'), /Other\/Aurora_Catalyst/);
    assert.deepEqual(calls, []);
  });

  it('succeeds when nothing is installed', () => {
    const { fx, calls } = fake({ launchctl: () => ({ status: 113, output: 'Could not find service' }) });

    assert.equal(runDaemon(['uninstall'], fx), 0);
    assert.ok(!calls.some((c) => c.startsWith('removeFile')));
  });
});

describe('runDaemon argv', () => {
  it('prints the usage and exits 2 for an unknown subcommand', () => {
    const { fx, err } = fake();

    assert.equal(runDaemon(['reinstall'], fx), 2);
    assert.match(err.join('\n'), /install --assignee @<id> \| status \| uninstall/);
  });
});
