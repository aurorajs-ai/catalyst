/**
 * `catalyst new` leaves the board of the new project empty and does not need the `backlog` binary.
 * `pnpm` is a stub on the PATH, so the test spawns no install.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { newMonorepo } from '../../../src/generator/handlers/monorepo.handler.ts';
import { clearGitIdentityEnv, setGitIdentityEnv } from './scaffold-fixtures.ts';

describe('newMonorepo — the board of the new project', () => {
  let tempDir: string;
  let originalPath: string | undefined;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-new-board-'));
    const bin = join(tempDir, 'bin');
    fs.mkdirSync(bin);
    fs.writeFileSync(join(bin, 'pnpm'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    originalPath = process.env.PATH;
    // Only the stub and the system directories: no `backlog` from the developer's machine.
    process.env.PATH = [bin, '/usr/bin', '/bin'].join(delimiter);
    setGitIdentityEnv();
  });

  afterEach(() => {
    process.env.PATH = originalPath;
    clearGitIdentityEnv();
    fs.rmSync(tempDir, { force: true, maxRetries: 5, recursive: true, retryDelay: 200 });
  });

  it('is created without the board CLI, and has no task', async () => {
    const project = join(tempDir, 'app');

    await newMonorepo(project, {}, '2.1.0');

    expect(fs.existsSync(join(project, '.backlog', 'config.yml'))).to.equal(true);
    expect(fs.existsSync(join(project, '.backlog', 'tasks'))).to.equal(false);
  }).timeout(120_000);
});
