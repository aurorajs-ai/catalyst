import { Config } from '@oclif/core';
import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import Pipeline, { getPipelineTemplatesDir } from '../../../src/commands/pipeline/index.ts';
import { getBaseTemplatesDir } from '../../../src/generator/engine/template-engine.ts';
import { bootstrapScaffoldRepository, renderScaffold } from '../../../src/generator/handlers/monorepo.handler.ts';
import type { PostMergeSteps } from '../../../src/generator/handlers/post-merge.handler.ts';
import { clearGitIdentityEnv, git, setGitIdentityEnv } from '../../generator/handlers/scaffold-fixtures.ts';

const PACKAGE_ROOT = process.cwd();

const COOLIFY_FILES = [
  '.github/workflows/deploy.yml',
  'backend/Dockerfile',
  'backend/Dockerfile.dockerignore',
  'frontend/Dockerfile',
  'frontend/Dockerfile.dockerignore',
];

/** The post-merge steps spawn pnpm: the tests inject these. */
const NO_STEPS: PostMergeSteps = {
  installDependencies() {},
  regenerateBusinessRulesIndex() {},
  regenerateGraphqlTypes() {},
};

const SET_DIR = join(getPipelineTemplatesDir(), 'github', 'coolify');

/** Runs the real command with the two prompts answered and the post-merge steps stubbed. */
async function pipeline(args: string[], to: string): Promise<{ error?: Error; output: string[] }> {
  const output: string[] = [];

  class TestPipeline extends Pipeline {
    override log(message?: string): void {
      output.push(message ?? '');
    }

    protected override postMergeSteps(): PostMergeSteps {
      return NO_STEPS;
    }

    protected override async selectFrom(): Promise<string> {
      return 'github';
    }

    protected override async selectTo(): Promise<string> {
      return to;
    }
  }

  try {
    const config = await Config.load({ root: PACKAGE_ROOT });
    await new TestPipeline(args, config).run();
  } catch (error) {
    return { error: error as Error, output };
  }

  return { output };
}

describe('pipeline', () => {
  let tempDir: string;
  let project: string;
  let version: string;

  beforeEach(async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'aurora-pipeline-'));
    project = join(tempDir, 'project');
    version = (await Config.load({ root: PACKAGE_ROOT })).version;
    setGitIdentityEnv();
  });

  afterEach(() => {
    process.chdir(PACKAGE_ROOT);
    clearGitIdentityEnv();
    rmSync(tempDir, { force: true, recursive: true });
  });

  /** A project created by the running CLI: scaffold committed on aurora/scaffold, `main` checked out. */
  function createProject(): void {
    renderScaffold(getBaseTemplatesDir(), project, version, 'project');
    bootstrapScaffoldRepository(project);
    process.chdir(project);
  }

  /** Commits the five files of the set into the project's own branch, as a project that adopts them does. */
  function commitSetFiles(override: Record<string, string> = {}): void {
    for (const file of COOLIFY_FILES) {
      const target = join(project, file);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, override[file] ?? readFileSync(join(SET_DIR, file), 'utf8'));
    }

    git(project, 'add', '-A');
    git(project, 'commit', '-qm', 'chore: pipeline files');
  }

  it('shows help without a --force flag', async () => {
    const { stdout } = await runCommand('pipeline --help');
    expect(stdout).to.contain('Install a deploy workflow');
    expect(stdout).to.not.contain('--force');
  });

  describe('template location', () => {
    it('resolves the sets next to the compiled module, so dist/templates/pipeline when installed', () => {
      const commandDir = resolve(PACKAGE_ROOT, 'src', 'commands', 'pipeline');

      expect(getPipelineTemplatesDir()).to.equal(resolve(commandDir, '..', '..', 'templates', 'pipeline'));
      expect(existsSync(join(getPipelineTemplatesDir(), 'github', 'coolify'))).to.equal(true);
      expect(dirname(dirname(getPipelineTemplatesDir()))).to.equal(resolve(PACKAGE_ROOT, 'src'));
    });
  });

  describe('github/coolify', () => {
    it('merges the five files with the template bytes and records the set in the lockfile', async () => {
      createProject();

      const { error } = await pipeline([], 'coolify');

      expect(error).to.equal(undefined);
      for (const file of COOLIFY_FILES) {
        expect(readFileSync(join(project, file), 'utf8'), file).to.equal(readFileSync(join(SET_DIR, file), 'utf8'));
        expect(git(project, 'show', `aurora/scaffold:${file}`), file).to.equal(
          readFileSync(join(SET_DIR, file), 'utf8').trimEnd(),
        );
      }

      expect(readFileSync(join(project, 'aurora.lock.yaml'), 'utf8')).to.contain('pipeline: github/coolify');
      expect(git(project, 'status', '--porcelain')).to.equal('');
    });

    it('adds exactly the five files of the set, never the README that explains the sets', async () => {
      createProject();
      const before = git(project, 'ls-files').split('\n');

      const { error } = await pipeline([], 'coolify');

      expect(error).to.equal(undefined);
      const added = git(project, 'ls-files')
        .split('\n')
        .filter((file) => !before.includes(file));
      expect(added).to.deep.equal(COOLIFY_FILES);
    });

    it('refuses without a lockfile, naming it, and writes nothing', async () => {
      createProject();
      git(project, 'rm', '-q', 'aurora.lock.yaml');
      git(project, 'commit', '-qm', 'chore: drop lockfile');
      const head = git(project, 'rev-parse', 'HEAD');
      const tip = git(project, 'rev-parse', 'aurora/scaffold');

      const { error } = await pipeline([], 'coolify');

      expect(error?.message).to.contain('aurora.lock.yaml not found at the project root');
      expect(git(project, 'rev-parse', 'HEAD')).to.equal(head);
      expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
      expect(existsSync(join(project, 'backend/Dockerfile'))).to.equal(false);
    });

    it('refuses when the lockfile records another CLI version, naming both and catalyst upgrade', async () => {
      createProject();
      writeFileSync(join(project, 'aurora.lock.yaml'), 'cliVersion: 0.0.1\npackages: []\n');
      git(project, 'commit', '-qam', 'chore: old lockfile');
      const tip = git(project, 'rev-parse', 'aurora/scaffold');

      const { error } = await pipeline([], 'coolify');

      expect(error?.message).to.contain('0.0.1');
      expect(error?.message).to.contain(version);
      expect(error?.message).to.contain('catalyst upgrade');
      expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
      expect(existsSync(join(project, 'backend/Dockerfile'))).to.equal(false);
    });

    it('refuses a bare locked name the CLI does not ship, naming it, and writes nothing', async () => {
      createProject();
      writeFileSync(join(project, 'aurora.lock.yaml'), `cliVersion: ${version}\npackages:\n  - ghost-package\n`);
      git(project, 'commit', '-qam', 'chore: lock a package the CLI does not ship');
      const head = git(project, 'rev-parse', 'HEAD');
      const tip = git(project, 'rev-parse', 'aurora/scaffold');

      const { error } = await pipeline([], 'coolify');

      expect(error?.message).to.contain('ghost-package');
      expect(git(project, 'rev-parse', 'HEAD')).to.equal(head);
      expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
      expect(git(project, 'status', '--porcelain')).to.equal('');
      expect(existsSync(join(project, 'backend/Dockerfile'))).to.equal(false);
    });

    it('adopts files committed with the exact template bytes without conflict', async () => {
      createProject();
      commitSetFiles();

      const { error } = await pipeline([], 'coolify');

      expect(error).to.equal(undefined);
      expect(git(project, 'status', '--porcelain')).to.equal('');
      for (const file of COOLIFY_FILES) {
        expect(readFileSync(join(project, file), 'utf8'), file).to.equal(readFileSync(join(SET_DIR, file), 'utf8'));
      }

      expect(readFileSync(join(project, 'aurora.lock.yaml'), 'utf8')).to.contain('pipeline: github/coolify');
    });

    it('reports a committed file with other content as a conflict and leaves the merge in progress', async () => {
      createProject();
      commitSetFiles({ 'backend/Dockerfile': 'FROM project-own\n' });

      const { error } = await pipeline([], 'coolify');

      expect(error?.message).to.contain('backend/Dockerfile');
      expect((error as { oclif?: { exit?: number } }).oclif?.exit).to.equal(1);
      expect(existsSync(join(project, '.git', 'MERGE_HEAD'))).to.equal(true);
      expect(git(project, 'diff', '--name-only', '--diff-filter=U')).to.equal('backend/Dockerfile');
    });

    it('no longer accepts --force', async () => {
      createProject();

      const { error } = await pipeline(['--force'], 'coolify');

      expect(error?.message).to.match(/Nonexistent flag/);
      expect(existsSync(join(project, 'backend/Dockerfile'))).to.equal(false);
    });
  });

  describe('mobile application', () => {
    const MOBILE = { id: 'com.aurora.orion', name: 'Orion' };
    const mobileFiles = (): string[] => git(project, 'ls-files', 'mobile').split('\n').filter(Boolean);

    it('keeps the mobile files and the lockfile field of a project that declares it', async () => {
      renderScaffold(getBaseTemplatesDir(), project, version, 'project', { mobile: MOBILE });
      bootstrapScaffoldRepository(project);
      process.chdir(project);
      const before = mobileFiles();
      const config = readFileSync(join(project, 'mobile/capacitor.config.ts'), 'utf8');

      const { error } = await pipeline([], 'coolify');

      expect(error).to.equal(undefined);
      expect(before.length).to.be.greaterThan(50);
      expect(mobileFiles()).to.deep.equal(before);
      expect(readFileSync(join(project, 'mobile/capacitor.config.ts'), 'utf8')).to.equal(config);
      expect(readFileSync(join(project, 'aurora.lock.yaml'), 'utf8')).to.contain(
        'pipeline: github/coolify\nmobile:\n  id: com.aurora.orion\n  name: Orion\n',
      );
    });

    it('adds no mobile file to a project without the field and leaves its own mobile folder alone', async () => {
      createProject();
      mkdirSync(join(project, 'mobile'));
      writeFileSync(join(project, 'mobile/own.ts'), '// project owned\n');
      git(project, 'add', '-A');
      git(project, 'commit', '-qm', 'feat: own mobile folder');

      const { error } = await pipeline([], 'coolify');

      expect(error).to.equal(undefined);
      expect(mobileFiles()).to.deep.equal(['mobile/own.ts']);
      expect(git(project, 'ls-tree', '-r', '--name-only', 'aurora/scaffold')).to.not.match(/^mobile/m);
      expect(readFileSync(join(project, 'aurora.lock.yaml'), 'utf8')).to.not.contain('mobile');
    });
  });
});
