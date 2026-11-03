import { Command, Flags } from '@oclif/core';
import chalk from 'chalk';
import { join, resolve } from 'node:path';
import ora from 'ora';

import { writeOAuthKeyPair } from '../../generator/handlers/oauth-key-pair.js';

export default class Keys extends Command {
  static description =
    'Generate RSA private key and public key (defaults to ./backend/.keys)';
  static examples = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --out ./keys',
  ];
  static flags = {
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

    const dir = flags.out
      ? resolve(flags.out)
      : join(process.cwd(), 'backend', '.keys');
    const { privatePath, publicPath } = writeOAuthKeyPair(dir);

    spinner.succeed('Keypair generated');

    this.log('');
    this.log(
      chalk.green('✔'),
      `Private key saved in ${chalk.bold(privatePath)}`,
    );
    this.log(
      chalk.green('✔'),
      `Public key saved in  ${chalk.bold(publicPath)}`,
    );
    this.log('');
  }
}
