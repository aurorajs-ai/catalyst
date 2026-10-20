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
        scripts: { 'br:generate': 'node -e "require(\'node:fs\').writeFileSync(\'br-generate.marker\', \'ran\')"' },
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
    regenerateBusinessRulesIndex(projectDir, process.env);

    expect(fs.existsSync(join(projectDir, 'br-generate.marker'))).to.be.true;
    expect(fs.existsSync(join(elsewhere, 'br-generate.marker'))).to.be.false;
  });
});
