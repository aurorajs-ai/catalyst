/**
 * Tests for `bootstrapScaffoldRepository`, the git bootstrap of `catalyst new`. Runs real git in a
 * temp dir.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

import { bootstrapScaffoldRepository, renderScaffold } from '../../../src/generator/handlers/monorepo.handler.ts';
import { clearGitIdentityEnv, git, setGitIdentityEnv, writeTree } from './scaffold-fixtures.ts';

describe('bootstrapScaffoldRepository', () => {
  let projectDir: string;

  beforeEach(() => {
    projectDir = fs.mkdtempSync(join(tmpdir(), 'aurora-bootstrap-scaffold-'));
    writeTree(projectDir, {
      '.gitignore': 'node_modules\n',
      'backend/src/main.ts': '// back',
      'frontend/src/main.ts': '// front',
      'package.json': '{}',
    });
    setGitIdentityEnv();
  });

  afterEach(() => {
    clearGitIdentityEnv();
    fs.rmSync(projectDir, { force: true, recursive: true });
  });

  it('points aurora/scaffold and main at one single commit, with main checked out', () => {
    bootstrapScaffoldRepository(projectDir);

    expect(git(projectDir, 'rev-parse', 'aurora/scaffold')).to.equal(git(projectDir, 'rev-parse', 'main'));
    expect(git(projectDir, 'branch', '--show-current')).to.equal('main');
    expect(git(projectDir, 'rev-list', '--count', 'main')).to.equal('1');
    expect(git(projectDir, 'status', '--porcelain')).to.equal('');
  });

  it('commits exactly the rendered files', () => {
    bootstrapScaffoldRepository(projectDir);

    const committed = git(projectDir, 'ls-tree', '-r', '--name-only', 'aurora/scaffold').split('\n');

    expect(committed).to.have.members([
      '.gitignore',
      'backend/src/main.ts',
      'frontend/src/main.ts',
      'package.json',
    ]);
  });

describe('catalyst new lockfile', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-new-lockfile-'));
    setGitIdentityEnv();
  });

  afterEach(() => {
    clearGitIdentityEnv();
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('commits an empty lockfile with the CLI version on aurora/scaffold', () => {
    const templates = join(tempDir, 'templates');
    writeTree(templates, {
      'backend/application/src/main.ts': '// back',
      'frontend/application/src/main.ts': '// front',
      'monorepo/package.json': '{}',
    });
    const project = join(tempDir, 'app');

    renderScaffold(templates, project, '2.1.0', basename(project));
    bootstrapScaffoldRepository(project);

    expect(git(project, 'show', 'aurora/scaffold:aurora.lock.yaml')).to.equal(
      'cliVersion: 2.1.0\npackages: []',
    );
  });
});
});
