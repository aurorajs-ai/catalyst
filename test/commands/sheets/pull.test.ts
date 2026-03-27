import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('sheets pull', () => {
  it('shows help with --help flag', async () => {
    const { stdout } = await runCommand('sheets pull --help');
    expect(stdout).to.contain('Pull schemas from Google Sheets');
    expect(stdout).to.contain('--bc');
    expect(stdout).to.contain('--all');
    expect(stdout).to.contain('--config');
    expect(stdout).to.contain('--dry-run');
    expect(stdout).to.contain('--no-backup');
    expect(stdout).to.contain('--verbose');
  });

  it('errors when config file does not exist', async () => {
    const { error } = await runCommand(
      'sheets pull --config /nonexistent/aurora.yaml --bc test',
    );
    expect(error?.message).to.contain('Config file not found');
  });

  describe('with config file', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = mkdtempSync(join(tmpdir(), 'aurora-test-'));
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    it('errors when config has no sheets section', async () => {
      const configPath = join(tempDir, 'aurora.yaml');
      writeFileSync(
        configPath,
        `project:\n  name: test\n  repo: org/repo\nserver:\n  host: 1.2.3.4\n  plan: Default\nenvironments:\n  prod:\n    back:\n      domain: api.test.com\n      dns_zone: test.com\n`,
        'utf8',
      );
      const { error } = await runCommand(
        `sheets pull --config ${configPath} --bc test`,
      );
      expect(error?.message).to.contain('No "sheets" section found');
    });
  });
});
