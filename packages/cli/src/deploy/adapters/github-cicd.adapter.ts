import { execFileSync } from 'node:child_process';

import type { CiCdPort } from '../ports/cicd.port.js';
import type { LoggerPort } from '../ports/logger.port.js';

/** Runs `gh` with an argument array (no shell) and optional stdin; returns stdout. */
export type GhRunner = (args: string[], input?: string) => string;

const defaultRunner: GhRunner = (args, input) =>
  execFileSync('gh', args, {
    encoding: 'utf8',
    input,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

export class GithubCiCdAdapter implements CiCdPort {
  constructor(
    private readonly logger: LoggerPort,
    private readonly runner: GhRunner = defaultRunner,
  ) {}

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
    const spinner = this.logger.step('Configurando GitHub secrets...');

    for (const [name, value] of Object.entries(params.secrets)) {
      // gh reads the value from stdin when --body is absent: it never reaches argv.
      this.gh(['secret', 'set', name, '--repo', params.repo], value);
      this.logger.info(`  Secret: ${name}`);
    }

    spinner.succeed(
      `${Object.keys(params.secrets).length} secrets configurados en ${params.repo}`,
    );
  }

  async setVariables(params: {
    repo: string;
    variables: Record<string, string>;
  }): Promise<void> {
    const spinner = this.logger.step('Configurando GitHub variables...');

    for (const [name, value] of Object.entries(params.variables)) {
      this.gh(['variable', 'set', name, '--repo', params.repo, '--body', value]);
      this.logger.info(`  Variable: ${name}`);
    }

    spinner.succeed(
      `${Object.keys(params.variables).length} variables configuradas en ${params.repo}`,
    );
  }

  async verifyAuth(): Promise<void> {
    try {
      this.gh(['auth', 'status']);
    } catch {
      throw new Error(
        'No estás autenticado en GitHub CLI.\nEjecuta: gh auth login',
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
