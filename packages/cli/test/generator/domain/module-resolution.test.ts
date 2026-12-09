/**
 * `isModuleGenerated` — the resolution primitive tasks.md group 4 needs
 * (design.md D3, "Resolution test"): a YAML under `blueprint/` is NOT evidence
 * a cross-BC relation's target exists. Evidence is the target's OWN
 * generated backend module — its `@app/<bc>/<module>/index.ts` barrel, the
 * SAME barrel `upsertBcRelationsFile`'s import targets (HR-BARRELS-002) and
 * `buildBcRelationsModuleEntry`'s `importPath` names.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { isModuleGenerated } from '../../../src/generator/domain/module-resolution.js';

describe('isModuleGenerated', () => {
  let srcDir: string;
  let cleanup: () => void;

  beforeEach(() => {
    const root = fs.mkdtempSync(path.join(tmpdir(), 'module-resolution-'));
    srcDir = path.join(root, 'src');
    fs.mkdirSync(srcDir, { recursive: true });
    cleanup = () => fs.rmSync(root, { force: true, recursive: true });
  });

  afterEach(() => cleanup());

  it('is true when the module barrel exists on disk', () => {
    const moduleDir = path.join(srcDir, '@app', 'o-auth', 'application');
    fs.mkdirSync(moduleDir, { recursive: true });
    fs.writeFileSync(path.join(moduleDir, 'index.ts'), 'export {};\n', 'utf8');

    expect(isModuleGenerated(srcDir, 'o-auth', 'application')).to.be.true;
  });

  it('is false when only the bounded context directory exists but not the module', () => {
    fs.mkdirSync(path.join(srcDir, '@app', 'o-auth'), { recursive: true });

    expect(isModuleGenerated(srcDir, 'o-auth', 'application')).to.be.false;
  });

  it('is false when nothing exists at all (a YAML with no generated module)', () => {
    expect(isModuleGenerated(srcDir, 'o-auth', 'application')).to.be.false;
  });

  it('accepts a non-kebab bounded context / module name and normalizes internally', () => {
    const moduleDir = path.join(srcDir, '@app', 'o-auth', 'application');
    fs.mkdirSync(moduleDir, { recursive: true });
    fs.writeFileSync(path.join(moduleDir, 'index.ts'), 'export {};\n', 'utf8');

    expect(isModuleGenerated(srcDir, 'oAuth', 'application')).to.be.true;
  });
});
