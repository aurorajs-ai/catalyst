import { expect } from 'chai';
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { scanMdFiles } from '../../../src/ai/domain/skills-scanner.ts';

describe('skills-scanner scanMdFiles', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'skills-scanner-'));
  });

  afterEach(() => {
    rmSync(root, { force: true, recursive: true });
  });

  it('lists SKILL.md of a regular skill directory', () => {
    mkdirSync(join(root, 'skills', 'plain'), { recursive: true });
    writeFileSync(join(root, 'skills', 'plain', 'SKILL.md'), '# plain');

    expect(scanMdFiles(root, root)).to.deep.equal([
      join('skills', 'plain', 'SKILL.md'),
    ]);
  });

  it('lists SKILL.md of a skill directory that is a symlink to a directory', () => {
    const target = join(root, 'agents-store', 'linked');
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, 'SKILL.md'), '# linked');
    mkdirSync(join(root, 'skills'), { recursive: true });
    symlinkSync(target, join(root, 'skills', 'linked'), 'dir');

    expect(scanMdFiles(join(root, 'skills'), root)).to.deep.equal([
      join('skills', 'linked', 'SKILL.md'),
    ]);
  });

  it('skips a dangling symlink without throwing', () => {
    mkdirSync(join(root, 'skills'), { recursive: true });
    symlinkSync(join(root, 'missing'), join(root, 'skills', 'dangling'));

    expect(scanMdFiles(join(root, 'skills'), root)).to.deep.equal([]);
  });
});
