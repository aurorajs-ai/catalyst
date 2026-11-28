/**
 * Command-level tests for `catalyst upgrade`. The project is a real git repository built from the
 * CLI's own scaffold templates, so an unchanged scaffold is an up-to-date project; conflicts and a
 * missing branch are staged by editing that repository.
 */

import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

import Upgrade from '../../../src/commands/upgrade/index.js';
import { getBaseTemplatesDir } from '../../../src/generator/engine/template-engine.js';
import {
  bootstrapScaffoldRepository,
  renderScaffold,
} from '../../../src/generator/handlers/monorepo.handler.js';
import {
  clearGitIdentityEnv,
  git,
  setGitIdentityEnv,
} from '../../generator/handlers/scaffold-fixtures.js';

const CONFLICTED_FILE = 'package.json';
// `upgrade` compares against the running CLI version, so an up-to-date project must be rendered with it
const CLI_VERSION: string = JSON.parse(
  fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
).version;

describe('upgrade', () => {
  let originalCwd: string;
  let project: string;

  /** Renders the real scaffold; `scaffoldTail` is appended to the file `CONFLICTED_FILE` first. */
  function createProject(scaffoldTail = ''): void {
    renderScaffold(getBaseTemplatesDir(), project, CLI_VERSION, basename(project));
    fs.appendFileSync(join(project, CONFLICTED_FILE), scaffoldTail);
    bootstrapScaffoldRepository(project);
  }

  beforeEach(() => {
    originalCwd = process.cwd();
    project = fs.mkdtempSync(join(tmpdir(), 'catalyst-upgrade-cmd-'));
    setGitIdentityEnv();
    process.chdir(project);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    clearGitIdentityEnv();
    fs.rmSync(project, { force: true, recursive: true });
  });

  it('exits 0 and reports an up-to-date scaffold when nothing changed', async () => {
    createProject();
    const mainBefore = git(project, 'rev-parse', 'main');

    const { error, stdout } = await runCommand('upgrade');

    expect(error).to.equal(undefined);
    expect(stdout).to.contain('The scaffold is already up to date.');
    expect(git(project, 'rev-parse', 'main')).to.equal(mainBefore);
  });

  it('names the board after the main checkout when it runs from a linked worktree', async () => {
    createProject();
    const worktree = fs.mkdtempSync(join(tmpdir(), 'catalyst-upgrade-worktree-'));

    try {
      git(project, 'worktree', 'add', '-b', 'chore/upgrade', worktree);
      process.chdir(worktree);

      const { error, stdout } = await runCommand('upgrade');

      expect(error).to.equal(undefined);
      expect(stdout).to.contain('The scaffold is already up to date.');
      expect(fs.readFileSync(join(worktree, '.backlog', 'config.yml'), 'utf8')).to.contain(
        `project_name: ${JSON.stringify(basename(project))}`,
      );
    } finally {
      process.chdir(project);
      fs.rmSync(worktree, { force: true, recursive: true });
    }
  });

  it('exits non-zero and lists the conflicted paths when the project edited what the scaffold changes', async () => {
    // The recorded scaffold differs from the real one on a trailing line the project also edited
    createProject('\n// scaffold line\n');
    fs.appendFileSync(join(project, CONFLICTED_FILE), '// project line\n');
    git(project, 'commit', '-am', 'feat: edit the same lines');

    const { error } = await runCommand('upgrade');

    expect(error).to.not.equal(undefined);
    expect(error?.oclif?.exit).to.not.equal(0);
    expect(error?.message).to.contain(CONFLICTED_FILE);
    expect(fs.existsSync(join(project, '.git', 'MERGE_HEAD'))).to.equal(true);
  });

  it('exits non-zero naming aurora/scaffold when the branch is missing', async () => {
    createProject();
    git(project, 'branch', '-m', 'aurora/scaffold', 'renamed');

    const { error } = await runCommand('upgrade');

    expect(error).to.not.equal(undefined);
    expect(error?.message).to.contain('aurora/scaffold');
    expect(error?.message).to.contain('not found');
  });

  it('describes the lockfile, the vendor branch and the unrun post-merge steps in its help', () => {
    expect(Upgrade.description).to.contain('aurora.lock.yaml');
    expect(Upgrade.description).to.contain('refuses to run without it');
    expect(Upgrade.description).to.contain('every locked package');
    expect(Upgrade.description).to.contain('aurora/scaffold');
    expect(Upgrade.description).to.contain('names the post-merge steps to run after the resolution');
    expect(Upgrade.description).to.contain('leaves the merge in progress');
  });
});
