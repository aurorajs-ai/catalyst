import { Config } from '@oclif/core';
import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import Pipeline, { getPipelineTemplatesDir } from '../../../src/commands/pipeline/index.js';

const PACKAGE_ROOT = process.cwd();

const COOLIFY_FILES = [
  '.github/workflows/deploy.yml',
  'backend/Dockerfile',
  'backend/Dockerfile.dockerignore',
  'frontend/Dockerfile',
  'frontend/Dockerfile.dockerignore',
];

function filesUnder(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const path = join(dir, entry.name);
      return entry.isDirectory() ? filesUnder(path, base) : [path.slice(base.length + 1)];
    })
    .sort();
}

/** Runs the real command with the two prompts answered. */
async function pipeline(args: string[], to: string): Promise<{ error?: Error; output: string[] }> {
  const output: string[] = [];

  class TestPipeline extends Pipeline {
    override log(message?: string): void {
      output.push(message ?? '');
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

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'aurora-pipeline-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(PACKAGE_ROOT);
    rmSync(tempDir, { force: true, recursive: true });
  });

  it('shows help with --help flag', async () => {
    const { stdout } = await runCommand('pipeline --help');
    expect(stdout).to.contain('Generate a deploy workflow');
    expect(stdout).to.contain('--force');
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
    it('writes the five files of the set, dotfiles included', async () => {
      const { error, output } = await pipeline([], 'coolify');

      expect(error).to.equal(undefined);
      expect(filesUnder(tempDir)).to.deep.equal(COOLIFY_FILES);
      expect(output.join('\n')).to.contain('.github/workflows/deploy.yml');
    });

    it('copies the template bytes unchanged', async () => {
      await pipeline([], 'coolify');

      const source = join(getPipelineTemplatesDir(), 'github', 'coolify');
      for (const file of COOLIFY_FILES) {
        expect(readFileSync(join(tempDir, file), 'utf8'), file).to.equal(readFileSync(join(source, file), 'utf8'));
      }
    });

    it('writes nothing and names every existing destination when any exists', async () => {
      mkdirSync(join(tempDir, 'backend'), { recursive: true });
      mkdirSync(join(tempDir, 'frontend'), { recursive: true });
      writeFileSync(join(tempDir, 'backend/Dockerfile'), 'mine');
      writeFileSync(join(tempDir, 'frontend/Dockerfile.dockerignore'), 'mine');

      const { error } = await pipeline([], 'coolify');

      expect(error?.message).to.contain('backend/Dockerfile');
      expect(error?.message).to.contain('frontend/Dockerfile.dockerignore');
      expect(error?.message).to.contain('--force');
      expect(error?.message).to.not.contain('deploy.yml');
      expect(filesUnder(tempDir)).to.deep.equal(['backend/Dockerfile', 'frontend/Dockerfile.dockerignore']);
      expect(readFileSync(join(tempDir, 'backend/Dockerfile'), 'utf8')).to.equal('mine');
    });

    it('overwrites every file with --force', async () => {
      mkdirSync(join(tempDir, 'backend'), { recursive: true });
      writeFileSync(join(tempDir, 'backend/Dockerfile'), 'mine');

      const { error } = await pipeline(['--force'], 'coolify');

      expect(error).to.equal(undefined);
      expect(filesUnder(tempDir)).to.deep.equal(COOLIFY_FILES);
      expect(readFileSync(join(tempDir, 'backend/Dockerfile'), 'utf8')).to.not.equal('mine');
    });

    it('does not copy the pipeline README that explains the sets', async () => {
      await pipeline([], 'coolify');

      expect(filesUnder(tempDir).some((file) => file.toLowerCase().includes('readme'))).to.equal(false);
    });
  });

  describe('github/plesk', () => {
    it('writes the Plesk workflow to .github/workflows/deploy.yml', async () => {
      const { error } = await pipeline([], 'plesk');

      expect(error).to.equal(undefined);
      expect(filesUnder(tempDir)).to.deep.equal(['.github/workflows/deploy.yml']);
      const content = readFileSync(join(tempDir, '.github/workflows/deploy.yml'), 'utf8');
      expect(content).to.contain('name: Deploy monorepo for Plesk');
      expect(content).to.contain('environments/**');
      expect(content).to.contain('deploy-backend:');
      expect(content).to.contain('deploy-frontend:');
    });

    it('refuses to overwrite without --force, naming the file', async () => {
      mkdirSync(join(tempDir, '.github/workflows'), { recursive: true });
      writeFileSync(join(tempDir, '.github/workflows/deploy.yml'), 'existing');

      const { error } = await pipeline([], 'plesk');

      expect(error?.message).to.contain('.github/workflows/deploy.yml');
      expect(error?.message).to.contain('already exist');
      expect(readFileSync(join(tempDir, '.github/workflows/deploy.yml'), 'utf8')).to.equal('existing');
    });

    it('overwrites with --force', async () => {
      mkdirSync(join(tempDir, '.github/workflows'), { recursive: true });
      writeFileSync(join(tempDir, '.github/workflows/deploy.yml'), 'existing');

      const { error } = await pipeline(['--force'], 'plesk');

      expect(error).to.equal(undefined);
      expect(readFileSync(join(tempDir, '.github/workflows/deploy.yml'), 'utf8')).to.contain('Plesk');
    });
  });
});
