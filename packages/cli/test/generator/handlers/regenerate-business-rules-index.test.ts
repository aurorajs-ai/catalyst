/**
 * `regenerateBusinessRulesIndex` — the one place that decides where `pnpm br:generate` runs. Every
 * other handler works inside `backend/` or `frontend/`; this script lives at the monorepo root.
 * Runs the real command against a tmp project whose `br:generate` is a stub that writes a marker into
 * its working directory, from a different `process.cwd()`: a wrong `cwd` leaves no marker there.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { regenerateBusinessRulesIndex } from '../../../src/generator/handlers/handler-utils.js';

describe('regenerateBusinessRulesIndex', () => {
  let projectDir: string;
  let elsewhere: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    projectDir = fs.mkdtempSync(join(tmpdir(), 'aurora-br-regenerate-'));
    elsewhere = fs.mkdtempSync(join(tmpdir(), 'aurora-br-elsewhere-'));
    fs.writeFileSync(
      join(projectDir, 'package.json'),
      JSON.stringify({
        name: 'br-regenerate-fixture',
        scripts: { 'br:generate': 'node -e "require(\'node:fs\').writeFileSync(\'br-generate.marker\', process.env.NODE_OPTIONS ?? \'\')"' },
      }),
    );
    process.chdir(elsewhere);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(projectDir, { force: true, recursive: true });
    fs.rmSync(elsewhere, { force: true, recursive: true });
  });

  it('runs `pnpm br:generate` with the given monorepo root as its working directory', () => {
    regenerateBusinessRulesIndex(projectDir);

    expect(fs.existsSync(join(projectDir, 'br-generate.marker'))).to.be.true;
    expect(fs.existsSync(join(elsewhere, 'br-generate.marker'))).to.be.false;
  });

  it('strips NODE_OPTIONS from the child environment (the dev-mode ts-node loader)', () => {
    const saved = process.env.NODE_OPTIONS;
    process.env.NODE_OPTIONS = '--max-old-space-size=256';
    try {
      regenerateBusinessRulesIndex(projectDir);
    } finally {
      if (saved === undefined) delete process.env.NODE_OPTIONS;
      else process.env.NODE_OPTIONS = saved;
    }

    expect(fs.readFileSync(join(projectDir, 'br-generate.marker'), 'utf8')).to.equal('');
  });
});
