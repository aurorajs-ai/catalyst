/**
 * `catalyst new --mobile <id> [--mobile-name <name>]`: validation before any write, the default
 * name and the stored values. `pnpm` and `backlog` are stubs on the PATH, so no install runs.
 */

import { Config } from '@oclif/core';
import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import New from '../../../src/commands/new/index.js';
import { readProjectLockfile } from '../../../src/generator/domain/project-lockfile-io.js';
import { resolveMobileApplication } from '../../../src/generator/handlers/mobile-scaffold.js';
import { clearGitIdentityEnv, git, setGitIdentityEnv } from '../../generator/handlers/scaffold-fixtures.js';

const PACKAGE_ROOT = process.cwd();

/** Runs the real command; the install and the key steps are the stubs on the PATH. */
async function runNew(args: string[]): Promise<{ error?: Error; output: string[] }> {
  const output: string[] = [];

  class TestNew extends New {
    override log(message?: string): void {
      output.push(message ?? '');
    }
  }

  try {
    await new TestNew(args, await Config.load({ root: PACKAGE_ROOT })).run();
  } catch (error) {
    return { error: error as Error, output };
  }

  return { output };
}

describe('new --mobile', () => {
  const originalCwd = PACKAGE_ROOT;
  const originalPath = process.env.PATH;
  let workDir: string;

  beforeEach(() => {
    workDir = fs.mkdtempSync(join(tmpdir(), 'aurora-new-mobile-'));
    const bin = join(workDir, 'bin');
    fs.mkdirSync(bin);
    fs.writeFileSync(join(bin, 'pnpm'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    fs.writeFileSync(join(bin, 'backlog'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    process.env.PATH = `${bin}${delimiter}${originalPath}`;
    setGitIdentityEnv();
    fs.mkdirSync(join(workDir, 'cwd'));
    process.chdir(join(workDir, 'cwd'));
  });

  afterEach(() => {
    process.chdir(originalCwd);
    process.env.PATH = originalPath;
    clearGitIdentityEnv();
    fs.rmSync(workDir, { force: true, recursive: true });
  });

  const folders = (): string[] => fs.readdirSync(join(workDir, 'cwd'));
  const read = (file: string): string => fs.readFileSync(join(workDir, 'cwd', file), 'utf8');

  describe('validation, before anything is written', () => {
    it('rejects an identifier without a dot, explaining the form with an example, and creates no folder', async () => {
      const { error } = await runNew(['orion', '--mobile', 'orion']);

      expect(error?.message).to.match(/dot-separated/).and.to.contain('com.avvale.orion');
      expect(folders()).to.deep.equal([]);
    });

    for (const id of ['com.1orion', 'com.my-app', '.com.orion', 'com..orion', '']) {
      it(`rejects the identifier "${id}"`, async () => {
        const { error } = await runNew(['orion', '--mobile', id]);

        expect(error?.message, id).to.match(/Invalid --mobile.*dot-separated/s);
        expect(folders()).to.deep.equal([]);
      });
    }

    it('rejects --mobile-name without --mobile, naming --mobile, and creates no folder', async () => {
      const { error } = await runNew(['orion', '--mobile-name', 'Orion']);

      expect(error?.message).to.contain('--mobile');
      expect(folders()).to.deep.equal([]);
    });

    for (const name of ['', '   ', 'two\nlines', 'bell\u0007']) {
      it(`rejects the name ${JSON.stringify(name)}`, async () => {
        const { error } = await runNew(['orion', '--mobile', 'com.avvale.orion', '--mobile-name', name]);

        expect(error?.message, JSON.stringify(name)).to.match(/Invalid --mobile.*name must be non-empty/s);
        expect(folders()).to.deep.equal([]);
      });
    }
  });

  describe('resolveMobileApplication', () => {
    it('is absent when --mobile is absent', () => {
      expect(resolveMobileApplication('orion')).to.equal(undefined);
    });

    it('defaults the name to the basename of the project folder', () => {
      expect(resolveMobileApplication('some/dir/orion', 'com.avvale.orion')).to.deep.equal({
        id: 'com.avvale.orion',
        name: 'orion',
      });
    });

    it('keeps the given name as typed', () => {
      expect(resolveMobileApplication('orion', 'com.avvale.orion', "L'Atelier & Co")).to.deep.equal({
        id: 'com.avvale.orion',
        name: "L'Atelier & Co",
      });
    });
  });

  describe('the created project', () => {
    it('stores the identifier and the name, and commits the mobile files in aurora/scaffold', async () => {
      const { error } = await runNew(['orion', '--mobile', 'com.avvale.orion', '--mobile-name', 'Orion App']);

      expect(error).to.equal(undefined);
      expect(readProjectLockfile(join(workDir, 'cwd', 'orion'))?.mobile).to.deep.equal({
        id: 'com.avvale.orion',
        name: 'Orion App',
      });
      expect(read('orion/mobile/capacitor.config.ts')).to.contain("appId: 'com.avvale.orion'").and.to.contain("appName: 'Orion App'");
      const committed = git(join(workDir, 'cwd', 'orion'), 'ls-tree', '-r', '--name-only', 'aurora/scaffold').split('\n');
      expect(committed).to.include.members(['mobile/capacitor.config.ts', 'scripts/mobile-dev.ts', '.claude/skills/catalyst-mobile/SKILL.md']);
    }).timeout(120_000);

    it('names the application after the project folder when --mobile-name is absent', async () => {
      const { error } = await runNew(['orion', '--mobile', 'com.avvale.orion']);

      expect(error).to.equal(undefined);
      expect(readProjectLockfile(join(workDir, 'cwd', 'orion'))?.mobile).to.deep.equal({
        id: 'com.avvale.orion',
        name: 'orion',
      });
    }).timeout(120_000);

    it('creates the project the CLI created before this option when --mobile is absent', async () => {
      const { error } = await runNew(['plain']);

      expect(error).to.equal(undefined);
      expect(fs.existsSync(join(workDir, 'cwd', 'plain', 'mobile'))).to.equal(false);
      expect(read('plain/aurora.lock.yaml')).to.not.contain('mobile');
    }).timeout(120_000);
  });
});
