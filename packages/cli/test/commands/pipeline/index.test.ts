import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('pipeline', () => {
  let tempDir: string;
  let origCwd: string;

  beforeEach(() => {
    tempDir = join(tmpdir(), `aurora-pipeline-${Date.now()}`);
    mkdirSync(tempDir, { recursive: true });
    origCwd = process.cwd();
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(origCwd);
    rmSync(tempDir, { force: true, recursive: true });
  });

  it('shows help with --help flag', async () => {
    const { stdout } = await runCommand('pipeline --help');
    expect(stdout).to.contain('Generate a deploy workflow');
    expect(stdout).to.contain('--force');
  });

  it('copies workflow file (auto-selects single options)', async () => {
    const { stdout } = await runCommand(['pipeline']);
    expect(stdout).to.contain('Workflow generated');

    const outputPath = join(tempDir, '.github/workflows/deploy.yml');
    expect(existsSync(outputPath)).to.be.true;

    const content = readFileSync(outputPath, 'utf8');
    expect(content).to.contain('name: Deploy');
    expect(content).to.contain('environments/**');
    expect(content).to.contain('resolve:');
    expect(content).to.contain('deploy-backend:');
    expect(content).to.contain('deploy-frontend:');
  });

  it('refuses to overwrite without --force', async () => {
    const outputDir = join(tempDir, '.github/workflows');
    mkdirSync(outputDir, { recursive: true });
    writeFileSync(join(outputDir, 'deploy.yml'), 'existing');

    const { error } = await runCommand(['pipeline']);
    expect(error?.message).to.contain('already exists');
  });

  it('overwrites with --force', async () => {
    const outputDir = join(tempDir, '.github/workflows');
    mkdirSync(outputDir, { recursive: true });
    writeFileSync(join(outputDir, 'deploy.yml'), 'existing');

    const { stdout } = await runCommand(['pipeline', '--force']);
    expect(stdout).to.contain('Workflow generated');

    const content = readFileSync(join(outputDir, 'deploy.yml'), 'utf8');
    expect(content).to.contain('name: Deploy');
  });
});
