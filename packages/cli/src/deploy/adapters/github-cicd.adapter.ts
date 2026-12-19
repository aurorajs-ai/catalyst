import { execFileSync } from 'node:child_process';

import type { CiCdPort, CiCdRunner } from '../ports/cicd.port.ts';
import type { LoggerPort } from '../ports/logger.port.ts';

import { childEnvironment } from '../domain/child-env.ts';

/** Runs `gh` with an argument array (no shell) and optional stdin; returns stdout. */
export type GhRunner = (args: string[], input?: string) => string;

const defaultRunner: GhRunner = (args, input) =>
  execFileSync('gh', args, {
    encoding: 'utf8',
    env: childEnvironment(),
    input,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

export class GithubCiCdAdapter implements CiCdPort {
  private readonly logger: LoggerPort;
  private readonly runner: GhRunner;

  constructor(
    logger: LoggerPort,
    runner: GhRunner = defaultRunner,
  ) {
    this.logger = logger;
    this.runner = runner;
  }

  async createRunnerRegistrationToken(params: { repo: string }): Promise<string> {
    // The token is the command's whole stdout: it is returned, never logged.
    return this.gh([
      'api',
      '--method',
      'POST',
      `repos/${params.repo}/actions/runners/registration-token`,
      '--jq',
      '.token',
    ]);
  }

  async deleteRunner(params: { id: number; repo: string }): Promise<void> {
    this.gh([
      'api',
      '--method',
      'DELETE',
      `repos/${params.repo}/actions/runners/${params.id}`,
    ]);
  }

  async deleteVariables(params: {
    names: string[];
    repo: string;
  }): Promise<void> {
    for (const name of params.names) {
      this.gh(['variable', 'delete', name, '--repo', params.repo]);
      this.logger.info(`  Variable deleted: ${name}`);
    }
  }

  async findRunnerByName(params: {
    name: string;
    repo: string;
  }): Promise<CiCdRunner | undefined> {
    // `--jq` runs per page, so the output is one JSON object per line across every page.
    const output = this.gh([
      'api',
      '--paginate',
      `repos/${params.repo}/actions/runners`,
      '--jq',
      '.runners[] | {id, name}',
    ]);
    const runners: CiCdRunner[] = output
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => JSON.parse(line));

    return runners.find((runner) => runner.name === params.name);
  }

  async listSecretNames(params: { repo: string }): Promise<string[]> {
    const output = this.gh(['secret', 'list', '--repo', params.repo, '--json', 'name']);
    const rows: Array<{ name: string }> = JSON.parse(output);

    return rows.map((row) => row.name);
  }

  async listVariables(params: {
    repo: string;
  }): Promise<Record<string, string>> {
    const output = this.gh([
      'variable',
      'list',
      '--repo',
      params.repo,
      '--json',
      'name,value',
    ]);
    const rows: Array<{ name: string; value: string }> = JSON.parse(output);

    return Object.fromEntries(rows.map((row) => [row.name, row.value]));
  }

  async setSecrets(params: {
    repo: string;
    secrets: Record<string, string>;
  }): Promise<void> {
    const spinner = this.logger.step('Setting GitHub secrets...');

    for (const [name, value] of Object.entries(params.secrets)) {
      // gh reads the value from stdin when --body is absent: it never reaches argv.
      this.gh(['secret', 'set', name, '--repo', params.repo], value);
      this.logger.info(`  Secret: ${name}`);
    }

    spinner.succeed(
      `${Object.keys(params.secrets).length} secret(s) set in ${params.repo}`,
    );
  }

  async setVariables(params: {
    repo: string;
    variables: Record<string, string>;
  }): Promise<void> {
    const spinner = this.logger.step('Setting GitHub variables...');

    for (const [name, value] of Object.entries(params.variables)) {
      this.gh(['variable', 'set', name, '--repo', params.repo, '--body', value]);
      this.logger.info(`  Variable: ${name}`);
    }

    spinner.succeed(
      `${Object.keys(params.variables).length} variable(s) set in ${params.repo}`,
    );
  }

  async verifyAuth(): Promise<void> {
    try {
      this.gh(['auth', 'status']);
    } catch {
      throw new Error(
        'You are not authenticated in GitHub CLI.\nRun: gh auth login',
      );
    }
  }

  private gh(args: string[], input?: string): string {
    try {
      return this.runner(args, input).trim();
    } catch (error_: unknown) {
      const error = error_ as { message: string; stderr?: string };
      throw new Error(`gh CLI error: ${error.stderr || error.message}`);
    }
  }
}
