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
      'monorepo/package.json': '{"name":"root"}',
      'monorepo/gitignore': 'node_modules\n',
      'backend/application/src/main.ts': '// back',
      'backend/application/npmrc': 'a=b\n',
      'frontend/application/src/main.ts': '// front',
      // The .env template lives outside the three trees and is copied by `new` after the install
      'backend/env/.env': 'SECRET=1',
    });
    const dest = join(tempDir, 'out');

    renderScaffold(templates, dest);

    expect(fs.readFileSync(join(dest, 'package.json'), 'utf8')).to.equal('{"name":"root"}');
    expect(fs.readFileSync(join(dest, '.gitignore'), 'utf8')).to.equal('node_modules\n');
    expect(fs.existsSync(join(dest, 'gitignore'))).to.equal(false);
    expect(fs.readFileSync(join(dest, 'backend', 'src', 'main.ts'), 'utf8')).to.equal('// back');
    expect(fs.readFileSync(join(dest, 'backend', '.npmrc'), 'utf8')).to.equal('a=b\n');
    expect(fs.readFileSync(join(dest, 'frontend', 'src', 'main.ts'), 'utf8')).to.equal('// front');
    expect(fs.existsSync(join(dest, 'backend', '.env'))).to.equal(false);
    expect(fs.existsSync(join(dest, 'pnpm-lock.yaml'))).to.equal(false);
  });

  it('fails naming the missing template tree', () => {
    const templates = join(tempDir, 'templates');
    writeTree(templates, { 'monorepo/package.json': '{}' });

    expect(() => renderScaffold(templates, join(tempDir, 'out'))).to.throw(
      /Backend application template not found/,
    );
  });
});
