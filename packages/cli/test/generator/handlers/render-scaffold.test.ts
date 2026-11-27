/**
 * Tests for `renderScaffold`, the copy shared by `catalyst new` and `catalyst upgrade`.
 *
 * Uses a small fixture templates directory (monorepo + backend/application + frontend/application)
 * in a real temp dir.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { renderScaffold } from '../../../src/generator/handlers/monorepo.handler.js';
import { writeTree } from './scaffold-fixtures.js';

describe('renderScaffold', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-render-scaffold-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('renders the three trees into root, backend/ and frontend/ and restores the dotfiles', () => {
    const templates = join(tempDir, 'templates');
    writeTree(templates, {
      'backend/application/npmrc': 'a=b\n',
      'backend/application/src/main.ts': '// back',
      // The .env template lives outside the three trees and is copied by `new` after the install
      'backend/env/.env': 'SECRET=1',
      'frontend/application/src/main.ts': '// front',
      'monorepo/gitignore': 'node_modules\n',
      'monorepo/package.json': '{"name":"root"}',
    });
    const dest = join(tempDir, 'out');

    renderScaffold(templates, dest, '2.1.0', 'demo');

    expect(fs.readFileSync(join(dest, 'package.json'), 'utf8')).to.equal('{"name":"root"}');
    expect(fs.readFileSync(join(dest, '.gitignore'), 'utf8')).to.equal('node_modules\n');
    expect(fs.existsSync(join(dest, 'gitignore'))).to.equal(false);
    expect(fs.readFileSync(join(dest, 'backend', 'src', 'main.ts'), 'utf8')).to.equal('// back');
    expect(fs.readFileSync(join(dest, 'backend', '.npmrc'), 'utf8')).to.equal('a=b\n');
    expect(fs.readFileSync(join(dest, 'frontend', 'src', 'main.ts'), 'utf8')).to.equal('// front');
    expect(fs.existsSync(join(dest, 'backend', '.env'))).to.equal(false);
    expect(fs.existsSync(join(dest, 'pnpm-lock.yaml'))).to.equal(false);
  });

  it('writes the package lockfile with no package and the CLI version', () => {
    const templates = join(tempDir, 'templates');
    writeTree(templates, {
      'backend/application/src/main.ts': '// back',
      'frontend/application/src/main.ts': '// front',
      'monorepo/package.json': '{}',
    });
    const dest = join(tempDir, 'out');

    renderScaffold(templates, dest, '2.1.0', 'demo');

    expect(fs.readFileSync(join(dest, 'aurora.lock.yaml'), 'utf8')).to.equal(
      'cliVersion: 2.1.0\npackages: []\n',
    );
  });

  it('names the board after the project in .backlog/config.yml, keeping the rest of the file', () => {
    const templates = join(tempDir, 'templates');
    writeTree(templates, {
      'backend/application/src/main.ts': '// back',
      'frontend/application/src/main.ts': '// front',
      'monorepo/.backlog/config.yml': 'project_name: "catalyst"\ndefault_status: "To Do"\n',
      'monorepo/package.json': '{}',
    });
    const dest = join(tempDir, 'out');

    renderScaffold(templates, dest, '2.1.0', 'tradichem-production-planning');

    expect(fs.readFileSync(join(dest, '.backlog', 'config.yml'), 'utf8')).to.equal(
      'project_name: "tradichem-production-planning"\ndefault_status: "To Do"\n',
    );
  });

  it('fails when the board config has no project_name line', () => {
    const templates = join(tempDir, 'templates');
    writeTree(templates, {
      'backend/application/src/main.ts': '// back',
      'frontend/application/src/main.ts': '// front',
      'monorepo/.backlog/config.yml': 'default_status: "To Do"\n',
      'monorepo/package.json': '{}',
    });

    expect(() => renderScaffold(templates, join(tempDir, 'out'), '2.1.0', 'demo')).to.throw(
      /project_name/,
    );
  });

  it('fails naming the missing template tree', () => {
    const templates = join(tempDir, 'templates');
    writeTree(templates, { 'monorepo/package.json': '{}' });

    expect(() => renderScaffold(templates, join(tempDir, 'out'), '2.1.0', 'demo')).to.throw(
      /Backend application template not found/,
    );
  });
});
