import { execSync } from 'node:child_process';

import type { CiCdPort } from '../ports/cicd.port.js';
import type { LoggerPort } from '../ports/logger.port.js';

export class GithubCiCdAdapter implements CiCdPort {
  constructor(private readonly logger: LoggerPort) {}

  async setSecrets(params: {
    repo: string;
    secrets: Record<string, string>;
  }): Promise<void> {
    const spinner = this.logger.step('Configurando GitHub secrets...');

    for (const [name, value] of Object.entries(params.secrets)) {
      this.gh(
        `secret set ${name} --repo ${params.repo} --body '${value.replaceAll("'", String.raw`'\''`)}'`,
      );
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
      this.gh(`variable set ${name} --repo ${params.repo} --body '${value}'`);
      this.logger.info(`  Variable: ${name}`);
    }

    spinner.succeed(
      `${Object.keys(params.variables).length} variables configuradas en ${params.repo}`,
    );
  }

  async verifyAuth(): Promise<void> {
    try {
      this.gh('auth status');
    } catch {
      throw new Error(
        'No estás autenticado en GitHub CLI.\nEjecuta: gh auth login',
      );
    }
  }

  private gh(args: string): string {
    try {
      return execSync(`gh ${args}`, { encoding: 'utf8', stdio: 'pipe' }).trim();
    } catch (error_: unknown) {
      const error = error_ as { message: string; stderr?: string };
      throw new Error(`gh CLI error: ${error.stderr || error.message}`);
    }
  }
}
