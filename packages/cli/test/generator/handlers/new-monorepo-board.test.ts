/**
 * `catalyst new` leaves the board of the new project empty and does not need the `backlog` binary.
 * `pnpm` is a stub on the PATH, so the test spawns no install.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { bootstrapScaffoldRepository, commitBoardDataVersion, newMonorepo, renderScaffold } from '../../../src/generator/handlers/monorepo.handler.ts';
import { clearGitIdentityEnv, git, setGitIdentityEnv, writeTree } from './scaffold-fixtures.ts';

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
    // `catalyst add` and `catalyst upgrade` refuse a project with modified tracked files.
    expect(git(project, 'diff', '--name-only', 'HEAD')).to.equal('');
  }).timeout(120_000);

  // The marker tells Backlog.md that the data needs no conversion. Delivered by `catalyst upgrade`,
  // it would leave the 1.x data of an existing project unconverted, with no message.
  it('carries the data version on main and never on the scaffold branch', () => {
    const templates = join(tempDir, 'templates');
    writeTree(templates, {
      'backend/application/src/main.ts': '// back',
      'frontend/application/src/main.ts': '// front',
      'monorepo/.backlog/config.yml': 'project_name: "catalyst"\ntask_prefix: "t"\nbacklog_data_version: "v2.0.2"\n',
      'monorepo/package.json': '{}',
    });
    const project = join(tempDir, 'app');

    renderScaffold(templates, project, '2.1.0', 'app');
    bootstrapScaffoldRepository(project);
    commitBoardDataVersion(templates, project);

    expect(git(project, 'show', 'aurora/scaffold:.backlog/config.yml')).to.equal('project_name: "app"\ntask_prefix: "t"');
    expect(git(project, 'show', 'main:.backlog/config.yml')).to.equal(
      'project_name: "app"\ntask_prefix: "t"\nbacklog_data_version: "v2.0.2"',
    );
    expect(git(project, 'status', '--porcelain')).to.equal('');
  });
});
