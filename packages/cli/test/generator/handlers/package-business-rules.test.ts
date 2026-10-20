/**
 * `installPackageBusinessRules` — the business-rules step of `catalyst add <package>`. Real
 * filesystem and the committed sidecar (`templates/backend/business-rules/<bc>/`); only `regenerate`
 * is a spy, because a tmp monorepo has no `br:generate` script (`regenerateBusinessRulesIndex` is
 * covered on its own).
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PackageDefinition } from '../../../src/generator/domain/config.js';

import { PACKAGES } from '../../../src/generator/domain/config.js';
import { getBaseTemplatesDir } from '../../../src/generator/engine/template-engine.js';
import { installPackageBusinessRules } from '../../../src/generator/handlers/add-package.handler.js';

const find = (folder: string): PackageDefinition =>
  PACKAGES.find((p) => p.packageFolder === folder)!;

const sidecarOf = (bc: string): string => join(getBaseTemplatesDir(), 'backend', 'business-rules', bc);

describe('installPackageBusinessRules', () => {
  let tempDir: string;
  let originalCwd: string;
  let regenerateCalls: Array<{ env: NodeJS.ProcessEnv; root: string; rulesPresent: boolean }>;

  const rulesDir = (bc: string) => join(tempDir, 'cliter', bc, 'business-rules');

  // Records whether the rules were already on disk when it ran: the order the spec requires.
  const regenerate = (root: string, env: NodeJS.ProcessEnv): void => {
    regenerateCalls.push({ env, root, rulesPresent: fs.existsSync(rulesDir('iam')) });
  };

  beforeEach(() => {
    originalCwd = process.cwd();
    // realpath: on macOS the tmp dir is a symlink and process.cwd() reports the resolved path.
    tempDir = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'aurora-package-rules-')));
    process.chdir(tempDir);
    regenerateCalls = [];
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('copies the rules of the three identity members into cliter/<bc>/business-rules/', async () => {
    await installPackageBusinessRules(find('identity'), {}, regenerate);

    for (const bc of ['iam', 'o-auth', 'tools']) {
      const expected = fs.readdirSync(sidecarOf(bc)).sort();

      expect(expected.length, `the ${bc} sidecar must hold rule files`).to.be.greaterThan(0);
      expect(fs.readdirSync(rulesDir(bc)).sort(), bc).to.deep.equal(expected);
    }
  });

  it('keeps an edited rule file and reports it without --force', async () => {
    const edited = join(rulesDir('iam'), 'account.md');
    fs.mkdirSync(rulesDir('iam'), { recursive: true });
    fs.writeFileSync(edited, 'local edits\n');

    const message = await installPackageBusinessRules(find('identity'), {}, regenerate);

    expect(fs.readFileSync(edited, 'utf8')).to.equal('local edits\n');
    expect(message).to.include('Skipped 1 existing file(s)');
  });

  it('overwrites an edited rule file with --force', async () => {
    const edited = join(rulesDir('iam'), 'account.md');
    fs.mkdirSync(rulesDir('iam'), { recursive: true });
    fs.writeFileSync(edited, 'local edits\n');

    const message = await installPackageBusinessRules(find('identity'), { force: true }, regenerate);

    expect(fs.readFileSync(edited)).to.deep.equal(fs.readFileSync(join(sidecarOf('iam'), 'account.md')));
    expect(message).to.equal(undefined);
  });

  it('creates nothing under cliter/ for a package without rules, and still regenerates', async () => {
    await installPackageBusinessRules(find('queue-manager'), {}, regenerate);

    expect(fs.existsSync(join(tempDir, 'cliter'))).to.be.false;
    expect(regenerateCalls).to.have.length(1);
  });

  it('regenerates once, after the copy, with the monorepo root and the process environment', async () => {
    await installPackageBusinessRules(find('identity'), {}, regenerate);

    expect(regenerateCalls).to.have.length(1);
    expect(regenerateCalls[0].root).to.equal(tempDir);
    expect(regenerateCalls[0].rulesPresent, 'rules must be copied before the index is regenerated').to.be
      .true;
    expect(regenerateCalls[0].env).to.equal(process.env);
  });
});
