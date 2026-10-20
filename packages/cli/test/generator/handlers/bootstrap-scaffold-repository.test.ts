/**
 * Tests for `bootstrapScaffoldRepository`, the git bootstrap of `catalyst new`. Runs real git in a
 * temp dir.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { bootstrapScaffoldRepository } from '../../../src/generator/handlers/monorepo.handler.js';
import { git, writeTree } from './scaffold-fixtures.js';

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
    // The bootstrap commits with the caller's identity, like any commit would
    process.env.GIT_AUTHOR_NAME = 'Test';
    process.env.GIT_AUTHOR_EMAIL = 'test@example.com';
    process.env.GIT_COMMITTER_NAME = 'Test';
    process.env.GIT_COMMITTER_EMAIL = 'test@example.com';
  });

  afterEach(() => {
    for (const name of ['GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL']) {
      delete process.env[name];
    }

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

  it('keeps files written after the bootstrap out of the scaffold commit', () => {
    bootstrapScaffoldRepository(projectDir);
    writeTree(projectDir, {
      'backend/.env': 'SECRET=1',
      'backend/src/@api/graphql.ts': '// codegen',
      'pnpm-lock.yaml': 'lockfileVersion: 9',
    });

    const committed = git(projectDir, 'ls-tree', '-r', '--name-only', 'aurora/scaffold').split('\n');

    expect(committed).to.not.include('pnpm-lock.yaml');
    expect(committed).to.not.include('backend/.env');
    expect(committed).to.not.include('backend/src/@api/graphql.ts');
    expect(fs.existsSync(join(projectDir, 'pnpm-lock.yaml'))).to.equal(true);
  });
});
