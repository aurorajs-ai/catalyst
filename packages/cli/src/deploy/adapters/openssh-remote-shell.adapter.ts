import { spawn } from 'node:child_process';

import type {
  RemoteRunOptions,
  RemoteRunResult,
  RemoteShellPort,
  RemoteTarget,
  RemoteUploadOptions,
} from '../ports/remote-shell.port.js';

import {
  buildScpArgs,
  buildSshInvocation,
  describeSshFailure,
} from '../domain/ssh-args.js';

/** `ssh` itself exits with 255 when the connection fails, whatever the remote command. */
const SSH_CONNECTION_FAILURE = 255;
const UPLOAD_TIMEOUT_MS = 120_000;
/** Read by the CLI only; the ssh and scp children have no use for them. */
const SECRET_ENV_VARS = new Set([
  'CATALYST_COOLIFY_ADMIN_PASSWORD',
  'CATALYST_SUDO_PASSWORD',
]);

function childEnvironment(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !SECRET_ENV_VARS.has(name)),
  );
}

interface AdapterOptions {
  scpBinary?: string;
  sshBinary?: string;
}

function execute(
  command: string,
  args: string[],
  stdin: string | undefined,
  timeoutMs: number,
): Promise<RemoteRunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      env: childEnvironment(),
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';

    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error(`${command} timed out after ${timeoutMs} ms.`));
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    // The remote side may exit without reading stdin; that is not an error here.
    child.stdin.on('error', () => {});
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ exitCode: code ?? 1, stderr, stdout });
    });

    child.stdin.end(stdin);
  });
}

function connectionError(
  result: RemoteRunResult,
  target: RemoteTarget,
): Error | undefined {
  if (result.exitCode === 0) {
    return undefined;
  }

  const described = describeSshFailure(result.stderr, target);
  return described ? new Error(described) : undefined;
}

/** Drives the system OpenSSH client; see {@link RemoteShellPort} for the secret contract. */
export class OpenSshRemoteShellAdapter implements RemoteShellPort {
  private readonly scpBinary: string;
  private readonly sshBinary: string;

  constructor(options: AdapterOptions = {}) {
    this.scpBinary = options.scpBinary ?? 'scp';
    this.sshBinary = options.sshBinary ?? 'ssh';
  }

  async run(options: RemoteRunOptions): Promise<RemoteRunResult> {
    const { args, stdin } = buildSshInvocation(options);
    const result = await execute(this.sshBinary, args, stdin, options.timeoutMs);

    if (result.exitCode === SSH_CONNECTION_FAILURE) {
      const failure = connectionError(result, options.target);
      if (failure) {
        throw failure;
      }
    }

    return result;
  }

  async upload(options: RemoteUploadOptions): Promise<void> {
    const args = buildScpArgs(options);
    const result = await execute(this.scpBinary, args, undefined, UPLOAD_TIMEOUT_MS);

    if (result.exitCode !== 0) {
      throw (
        connectionError(result, options.target) ??
        new Error(`Upload to ${options.target.host} failed: ${result.stderr.trim()}`)
      );
    }
  }
}
