/**
 * `npm pack` drops `.gitignore` and `.npmrc` from a tarball, so the scaffold mirror stores them as
 * `gitignore` and `npmrc`. `copyDirRecursive` restores the dot on copy; this pins that table.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { copyDirRecursive } from '../../../src/generator/handlers/handler-utils.js';

describe('copyDirRecursive — scaffold dotfiles', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = join(tmpdir(), `aurora-dotfiles-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    fs.mkdirSync(join(tempDir, 'src', 'nested'), { recursive: true });
    fs.writeFileSync(join(tempDir, 'src', 'gitignore'), 'node_modules\n');
    fs.writeFileSync(join(tempDir, 'src', 'npmrc'), 'shamefully-hoist=true\n');
    fs.writeFileSync(join(tempDir, 'src', 'nested', 'gitignore'), 'dist\n');
    fs.writeFileSync(join(tempDir, 'src', 'other.txt'), 'x');
  });

  afterEach(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('writes gitignore and npmrc as .gitignore and .npmrc, at any depth', () => {
    const dest = join(tempDir, 'dest');
    copyDirRecursive(join(tempDir, 'src'), dest);

    expect(fs.readFileSync(join(dest, '.gitignore'), 'utf8')).to.equal('node_modules\n');
    expect(fs.readFileSync(join(dest, '.npmrc'), 'utf8')).to.equal('shamefully-hoist=true\n');
    expect(fs.readFileSync(join(dest, 'nested', '.gitignore'), 'utf8')).to.equal('dist\n');
    expect(fs.existsSync(join(dest, 'gitignore'))).to.equal(false);
    expect(fs.existsSync(join(dest, 'npmrc'))).to.equal(false);
  });

  it('overwrites an existing file at the restored name', () => {
    const dest = join(tempDir, 'dest');
    fs.mkdirSync(dest);
    fs.writeFileSync(join(dest, '.gitignore'), 'mine\n');

    copyDirRecursive(join(tempDir, 'src'), dest);

    expect(fs.readFileSync(join(dest, '.gitignore'), 'utf8')).to.equal('node_modules\n');
  });

  it('leaves other names untouched', () => {
    const dest = join(tempDir, 'dest');
    copyDirRecursive(join(tempDir, 'src'), dest);
    expect(fs.existsSync(join(dest, 'other.txt'))).to.equal(true);
  });
});
