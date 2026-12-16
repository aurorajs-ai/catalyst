import { Command, Flags } from '@oclif/core';
import chalk from 'chalk';
import { dirname, join, resolve } from 'node:path';
import ora from 'ora';

import { loadConfig } from '../../deploy/domain/config.js';
import { resolveEnvironments } from '../../deploy/domain/environments.js';
import { readOauthSource } from '../../deploy/domain/oauth-keys.js';
import { type OAuthKeyPairPaths, writeOAuthKeyPair } from '../../generator/handlers/oauth-key-pair.js';

export default class Keys extends Command {
  static description =
    'Generate RSA private key and public key (defaults to ./backend/.keys, or the pair of one deployment environment with --env)';
  static examples = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --out ./keys',
    '<%= config.bin %> <%= command.id %> --env quality',
  ];
  static flags = {
    config: Flags.string({
      char: 'c',
      default: './aurora.yaml',
      description: 'Path to aurora.yaml config file (read only with --env)',
    }),
    env: Flags.string({
      description:
        'Generate the pair that provision uploads for this environment, oauth-{private,public}.<env>.key in its back.dir. Never overwrites a file. Only for an environment that has no pair yet: provision uploads the new one over the pair in use.',
      exclusive: ['out'],
    }),
    out: Flags.string({
      char: 'o',
      description: 'Output directory for the key files (default: backend/.keys)',
    }),
  };

  async run(): Promise<void> {
    const { flags } = await this.parse(Keys);

    this.log('');
    this.log(chalk.bold.cyan('━━━ RSA Key Generation ━━━'));
    this.log('');

    const spinner = ora('Generating RSA 2048-bit keypair').start();

    let paths: OAuthKeyPairPaths;
    try {
      paths = flags.env
        ? this.writeEnvironmentPair(flags.config, flags.env)
        : writeOAuthKeyPair(flags.out ? resolve(flags.out) : join(process.cwd(), 'backend', '.keys'));
    } catch (error) {
      spinner.fail('No keypair generated');
      throw error;
    }

    spinner.succeed('Keypair generated');

    this.log('');
    this.log(
      chalk.green('✔'),
      `Private key saved in ${chalk.bold(paths.privatePath)}`,
    );
    this.log(
      chalk.green('✔'),
      `Public key saved in  ${chalk.bold(paths.publicPath)}`,
    );
    if (flags.env) {
      this.log(
        chalk.yellow('⚠'),
        `If ${flags.env} already uses another pair, the next provision replaces it: every session ends and the stored secrets can no longer be decrypted.`,
      );
    }

    this.log('');
  }

  private writeEnvironmentPair(configPath: string, flag: string): OAuthKeyPairPaths {
    const config = loadConfig(configPath);
    const [environment] = resolveEnvironments(config, flag);
    // From the folder of aurora.yaml, where provision runs: `-c ../aurora.yaml` must not nest a second back.dir.
    const dir = resolve(dirname(configPath), config.environments.get(environment)!.back?.dir ?? 'backend');
    const privatePath = join(dir, `oauth-private.${environment}.key`);
    const publicPath = join(dir, `oauth-public.${environment}.key`);

    const source = readOauthSource(dir, environment);
    if (!('missing' in source)) {
      throw new Error(`${privatePath} and ${publicPath} already exist. Nothing was written.`);
    }

    source.missing.generate();

    return { privatePath, publicPath };
  }
}
