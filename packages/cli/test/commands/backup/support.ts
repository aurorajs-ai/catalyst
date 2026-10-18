import { type Command, Config } from '@oclif/core';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { LoggerPort, Spinner } from '../../../src/deploy/ports/logger.port.js';
import type { RemoteRunOptions, RemoteRunResult, RemoteShellPort } from '../../../src/deploy/ports/remote-shell.port.js';

import { BACKUP_SCRIPT_PATH } from '../../../src/deploy/domain/backup-entry-point.js';
import { PREFLIGHT_PROBE_SCRIPT } from '../../../src/deploy/domain/preflight.js';

export const TOKEN = '42|SessionTokenSecret0123456789AbCdEfGhIjKlMnOp';
export const COPY_ID = 'abcdefghjk';
const OPENSSH_KEY_HEAD = '-----BEGIN OPENSSH PRIVATE KEY-----\n';

const spinner: Spinner = { fail() {}, succeed() {}, warn() {} };

/** A logger that keeps what a command shows with `info`, `warn` and `success`. */
export class RecordingLogger implements LoggerPort {
  readonly lines: string[] = [];
  readonly logFilePath = '/dev/null';

  error(message: string): void {
    this.lines.push(message);
  }

  header(message: string): void {
    this.lines.push(message);
  }

  info(message: string): void {
    this.lines.push(message);
  }

  logError(): void {}

  step(): Spinner {
    return spinner;
  }

  success(message: string): void {
    this.lines.push(message);
  }

  warn(message: string): void {
    this.lines.push(message);
  }
}

/** The server behind the real adapter: a root SSH user, the script and the Coolify session. */
export class ScriptServer implements RemoteShellPort {
  readonly answers = new Map<string, RemoteRunResult>();
  readonly calls: RemoteRunOptions[] = [];
  readonly scripts: Array<{ argv: string[]; stdin?: string; subcommand: string }> = [];

  async run(options: RemoteRunOptions): Promise<RemoteRunResult> {
    this.calls.push(options);
    const text = options.argv.join(' ');

    if (text.includes(PREFLIGHT_PROBE_SCRIPT)) {
      return ok('[id]\n0\n[sudo]\nrc=0\n');
    }

    if (text.includes('createToken("catalyst-provision')) {
      return ok(`TOKEN=${TOKEN}\n`);
    }

    if (text.includes('->delete();')) {
      return ok('1\n');
    }

    const index = options.argv.indexOf(BACKUP_SCRIPT_PATH);
    if (index === -1) {
      throw new Error(`Unexpected remote command: ${text.slice(0, 120)}`);
    }

    const subcommand = options.argv[index + 1];
    this.scripts.push({ argv: options.argv, stdin: options.stdin, subcommand });

    return this.answers.get(subcommand) ?? ok('');
  }

  async upload(): Promise<void> {}
}

export const ok = (stdout: string): RemoteRunResult => ({ exitCode: 0, stderr: '', stdout });

/** An `aurora.yaml` with a prod environment that declares backups and a dev one that does not. */
export function writeBackupConfig(dir: string, provider = 'coolify'): string {
  const keyPath = join(dir, 'project.pem');
  writeFileSync(keyPath, OPENSSH_KEY_HEAD, 'utf8');
  const path = join(dir, 'aurora.yaml');
  writeFileSync(
    path,
    [
      'project: { name: demo, repo: org/demo }',
      `server: { host: 203.0.113.10, plan: Default, ssh: { user: root, private_key: ${keyPath} } }`,
      'deployment:',
      `  provider: ${provider}`,
      '  host: { automatic_reboot: "04:00", docker_address_pool: 172.30.0.0/16 }',
      '  coolify: { version: "4.4.6", admin: { username: admin, email: ops@avvale.com } }',
      '  backups:',
      '    destination: { type: s3, endpoint: "https://s3.example.com", bucket: copies, region: eu-west-1, path: demo }',
      'environments:',
      '  prod:',
      '    back: { database: { type: postgresql, name: prod_db, user: prod_user } }',
      '    front: {}',
      '    backups: { schedule: "*-*-* 03:00:00", retention_days: 30 }',
      '  dev: { back: {}, front: {} }',
      '',
    ].join('\n'),
    'utf8',
  );

  return path;
}

type CommandClass = new (argv: string[], config: Config) => Command;

/** Runs a command class the way oclif does, so flag parsing and `this.error` behave for real. */
export async function runCommandClass(Class: CommandClass, argv: string[]): Promise<void> {
  const config = await Config.load({ root: process.cwd() });
  await new Class(argv, config).run();
}

export async function failureOf(action: () => Promise<unknown>): Promise<string> {
  try {
    await action();
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('Expected the command to fail');
}

/** Replaces process.env with a recording proxy while `action` runs; returns the names it read. */
export async function envReadsDuring(action: () => Promise<unknown>): Promise<string[]> {
  const reads: string[] = [];
  const real = process.env;
  Object.defineProperty(process, 'env', {
    configurable: true,
    value: new Proxy(real, {
      get(target, name) {
        reads.push(String(name));

        return target[name as string];
      },
    }),
  });

  try {
    await action();
  } finally {
    Object.defineProperty(process, 'env', { configurable: true, value: real });
  }

  return reads;
}
