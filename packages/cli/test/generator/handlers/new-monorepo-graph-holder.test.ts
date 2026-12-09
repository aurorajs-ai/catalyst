/**
 * `catalyst new` creates the `board:graph` holder task after the install and fills it with
 * `pnpm backlog:graph --write`. `pnpm` and `backlog` are stubs on the PATH that record every call
 * (with its working directory) and can be told to fail, so the test spawns no install and no board.
 * What it pins is the ORDER (the second command needs `tsx`, which only the install provides), the
 * holder's shape, and that a failure of either step fails `catalyst new` with the command named.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { newMonorepo } from '../../../src/generator/handlers/monorepo.handler.js';
import { clearGitIdentityEnv, setGitIdentityEnv } from './scaffold-fixtures.js';

/** A stub that appends `<cwd>|<name> <args>` to $CALLS_FILE and exits 1 when its line has $FAIL_ON. */
const stubScript = (name: string): string =>
  [
    '#!/bin/sh',
    `line="$(pwd)|${name} $*"`,
    'echo "$line" >> "$CALLS_FILE"',
    'if [ -n "$FAIL_ON" ] && echo "$line" | grep -q -- "$FAIL_ON"; then',
    '  echo "stub failure: $line" >&2',
    '  exit 1',
    'fi',
    'exit 0',
    '',
  ].join('\n');

describe('newMonorepo — the graph-holder task', () => {
  let tempDir: string;
  let callsFile: string;
  let originalPath: string | undefined;

  const calls = (): string[] =>
    fs.existsSync(callsFile) ? fs.readFileSync(callsFile, 'utf8').trim().split('\n') : [];

  /** The recorded commands without their working directory. */
  const commands = (): string[] => calls().map((line) => line.slice(line.indexOf('|') + 1));

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-new-holder-'));
    callsFile = join(tempDir, 'calls.log');
    const bin = join(tempDir, 'bin');
    fs.mkdirSync(bin);
    fs.writeFileSync(join(bin, 'pnpm'), stubScript('pnpm'), { mode: 0o755 });
    fs.writeFileSync(join(bin, 'backlog'), stubScript('backlog'), { mode: 0o755 });
    originalPath = process.env.PATH;
    process.env.PATH = `${bin}${delimiter}${originalPath}`;
    process.env.CALLS_FILE = callsFile;
    setGitIdentityEnv();
  });

  afterEach(() => {
    process.env.PATH = originalPath;
    delete process.env.CALLS_FILE;
    delete process.env.FAIL_ON;
    clearGitIdentityEnv();
    // Under the full suite this removal intermittently hit ENOTEMPTY (something still writing into the
    // generated scaffold, cause not yet measured). Retries absorb the race; a removal that still fails
    // prints what remains, so the next occurrence names the writer.
    try {
      fs.rmSync(tempDir, { force: true, maxRetries: 5, recursive: true, retryDelay: 200 });
    } catch (error) {
      const left = fs.readdirSync(tempDir, { recursive: true }).slice(0, 50).join('\n  ');
      console.error(`[graph-holder teardown] ${tempDir} still holds:\n  ${left}`);
      throw error;
    }
  });

  it('creates the holder and renders the view after the install and the rules index', async () => {
    const project = join(tempDir, 'app');

    await newMonorepo(project, {}, '2.1.0');

    const all = commands();
    const install = all.indexOf('pnpm install');
    const rules = all.indexOf('pnpm br:generate');
    const create = all.findIndex((command) => command.startsWith('backlog task create'));
    const render = all.indexOf('pnpm backlog:graph --write');
    expect(install, 'pnpm install ran').to.be.at.least(0);
    expect(create, 'the holder was created').to.be.greaterThan(rules);
    expect(rules).to.be.greaterThan(install);
    expect(render, 'the view was rendered').to.be.greaterThan(create);
  }).timeout(120_000);

  it('creates exactly one task carrying the holder labels', async () => {
    const project = join(tempDir, 'app');

    await newMonorepo(project, {}, '2.1.0');

    const creations = commands().filter((command) => command.startsWith('backlog task create'));
    expect(creations).to.have.length(1);
    const [creation] = creations;
    expect(creation).to.contain('board:graph');
    expect(creation).to.contain('mode:supervised');
    expect(creation).to.contain('--ordinal 1');
  }).timeout(120_000);

  it('runs both commands inside the new project', async () => {
    const project = join(tempDir, 'app');

    await newMonorepo(project, {}, '2.1.0');

    const holderCalls = calls().filter(
      (line) => line.includes('|backlog task create') || line.includes('|pnpm backlog:graph'),
    );
    expect(holderCalls).to.have.length(2);
    for (const line of holderCalls) {
      expect(fs.realpathSync(line.slice(0, line.indexOf('|')))).to.equal(fs.realpathSync(project));
    }
  }).timeout(120_000);

  it('fails `catalyst new` naming the command when creating the holder fails', async () => {
    process.env.FAIL_ON = 'backlog task create';

    let failure: Error | undefined;
    try {
      await newMonorepo(join(tempDir, 'app'), {}, '2.1.0');
    } catch (error) {
      failure = error as Error;
    }

    expect(failure?.message).to.contain('backlog task create');
    expect(commands()).not.to.include('pnpm backlog:graph --write');
  }).timeout(120_000);

  it('fails `catalyst new` naming the command when rendering the view fails', async () => {
    process.env.FAIL_ON = 'backlog:graph';

    let failure: Error | undefined;
    try {
      await newMonorepo(join(tempDir, 'app'), {}, '2.1.0');
    } catch (error) {
      failure = error as Error;
    }

    expect(failure?.message).to.contain('backlog:graph');
  }).timeout(120_000);

  it('fails naming the binary when `backlog` is not on the PATH', async () => {
    fs.rmSync(join(tempDir, 'bin', 'backlog'));
    // Only the stub bin and the system directories: no `backlog` from the developer's machine.
    process.env.PATH = `${join(tempDir, 'bin')}${delimiter}/usr/bin${delimiter}/bin`;

    let failure: Error | undefined;
    try {
      await newMonorepo(join(tempDir, 'app'), {}, '2.1.0');
    } catch (error) {
      failure = error as Error;
    }

    // The spawn error of the missing binary itself, not any message that happens to say "backlog".
    expect(failure?.message).to.match(/spawnSync backlog ENOENT/);
  }).timeout(120_000);
});
