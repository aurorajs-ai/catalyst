import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import YAML from 'yaml';

import { PROJECT_LOCKFILE_NOT_FOUND } from '../../../src/generator/domain/project-lockfile.js';

// The end-of-run review-mode behaviour is verified at two levels:
//   - resolveReviewMode precedence (flags vs TTY): test/origin/interactive/review-mode.test.ts
//   - the interactive walk-through itself:          test/origin/interactive/review-session.test.ts
// Driving the *full* generate pipeline (real schema + user-modified files to
// actually emit `.origin`) through runCommand is an integration concern, not a
// unit test; per design Decision 5 the skip/interactive branches are asserted
// via those pure units. Here we cover the oclif flag wiring, which is what the
// command file owns.

describe('generate', () => {
  describe('review flags', () => {
    it('registers --review and --no-review in help', async () => {
      const { stdout } = await runCommand('generate --help');
      expect(stdout).to.contain('--review');
      expect(stdout).to.contain('--no-review');
    });

    it('rejects --review and --no-review together (mutually exclusive)', async () => {
      const { error } = await runCommand(
        'generate back module --name=iam/account --review --no-review',
      );
      expect(error).to.not.equal(undefined);
      expect(error?.message).to.contain('no-review');
    });
  });

  // reject-cross-bc-modulepath-without-target-schema: `assertRelationshipModulePathsExist`
  // (schema-loader.ts) is called right after `loadSchema` in this command, BEFORE any
  // generation step runs — so a broken `relationship.modulePath` must fail here, naming
  // the modulePath, and must write nothing to disk.
  describe('relationship modulePath authoring guard', () => {
    let cwd: string;
    let previousCwd: string;

    beforeEach(() => {
      cwd = mkdtempSync(join(tmpdir(), 'generate-modulepath-'));
      previousCwd = process.cwd();
      process.chdir(cwd);
    });

    afterEach(() => {
      process.chdir(previousCwd);
      rmSync(cwd, { force: true, recursive: true });
    });

    it('fails before writing anything when the module declares a relationship.modulePath with no matching schema', async () => {
      writeFileSync(join(cwd, 'aurora.lock.yaml'), 'cliVersion: 0.0.0\npackages: []\n', 'utf8');
      const dir = join(cwd, 'blueprint', 'iam');
      mkdirSync(dir, { recursive: true });
      writeFileSync(
        join(dir, 'widget.module.yaml'),
        YAML.stringify({
          aggregateName: 'IamWidget',
          aggregateProperties: [
            {
              name: 'ownerId',
              relationship: {
                aggregateName: 'Ghost',
                avoidConstraint: false,
                field: 'id',
                modulePath: 'iam/does-not-exist',
                type: 'many-to-one',
              },
              type: 'id',
            },
          ],
          boundedContextName: 'iam',
          hasAuditing: false,
          hasOAuth: false,
          hasTenant: false,
          moduleName: 'widget',
          moduleNames: 'widgets',
        }),
        'utf8',
      );

      const { error } = await runCommand('generate back module --name=iam/widget');

      expect(error).to.not.equal(undefined);
      expect(error?.message).to.contain('iam/does-not-exist');
      expect(existsSync(join(cwd, 'backend'))).to.equal(false);
    });
  });

  // D17: the owner of a bounded context decides where `generate` registers it, and the owner is
  // read from the lockfile, so a project without one is refused before anything is read or written.
  describe('project lockfile', () => {
    let cwd: string;
    let previousCwd: string;

    beforeEach(() => {
      cwd = mkdtempSync(join(tmpdir(), 'generate-lockfile-'));
      previousCwd = process.cwd();
      process.chdir(cwd);
    });

    afterEach(() => {
      process.chdir(previousCwd);
      rmSync(cwd, { force: true, recursive: true });
    });

    it('refuses without aurora.lock.yaml, with the adoption pointer, and writes nothing', async () => {
      mkdirSync(join(cwd, 'blueprint'));

      const { error } = await runCommand('generate back module --name=sales/order');

      expect(error?.message).to.contain(PROJECT_LOCKFILE_NOT_FOUND);
      expect(error?.message).to.contain('Adopt an installed project');
      expect(existsSync(join(cwd, 'backend'))).to.equal(false);
    });
  });

  // The blueprint folder is the first thing `generate` checks: before the ownership load that reads
  // `blueprint/packages/` and before any file is read or written.
  describe('blueprint folder', () => {
    let cwd: string;
    let previousCwd: string;

    beforeEach(() => {
      cwd = mkdtempSync(join(tmpdir(), 'generate-blueprint-'));
      previousCwd = process.cwd();
      process.chdir(cwd);
    });

    afterEach(() => {
      process.chdir(previousCwd);
      rmSync(cwd, { force: true, recursive: true });
    });

    it('fails naming blueprint/ and writes nothing when the folder is missing', async () => {
      const { error } = await runCommand('generate back module --name=iam/account');

      expect(error?.message).to.contain('blueprint/ folder not found');
      expect(error?.message).to.not.contain(PROJECT_LOCKFILE_NOT_FOUND);
      expect(existsSync(join(cwd, 'backend'))).to.equal(false);
    });

    it('names no folder other than blueprint/ when another folder holds the module definitions', async () => {
      const other = join(cwd, 'declarations', 'iam');
      mkdirSync(other, { recursive: true });
      writeFileSync(join(other, 'account.module.yaml'), 'moduleName: account\n', 'utf8');

      const { error } = await runCommand('generate back module --name=iam/account');

      expect(error?.message.replace(process.cwd(), '<cwd>')).to.equal('blueprint/ folder not found in <cwd>');
    });
  });
});
