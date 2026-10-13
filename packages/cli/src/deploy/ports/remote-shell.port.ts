import type { CoolifyServerTarget } from '../domain/deployment-resolver.js';

/** The connection data of one server: where to connect and with which key. */
export type RemoteTarget = Pick<
  CoolifyServerTarget,
  'host' | 'port' | 'privateKeyPath' | 'user'
>;

export interface RemoteRunOptions {
  /**
   * The remote command as separate arguments. They end up in a shell line on
   * the server, so they MUST be CLI constants or validated values, never a
   * secret.
   */
  argv: string[];
  /**
   * Written to the remote process standard input, then closed. This is the ONLY
   * channel for secrets: they must never reach argv, logs or error messages.
   */
  stdin?: string;
  target: RemoteTarget;
  timeoutMs: number;
}

export interface RemoteRunResult {
  exitCode: number;
  stderr: string;
  stdout: string;
}

export interface RemoteUploadOptions {
  /** Local directory, copied recursively as a subdirectory of `remoteDir` named after it. */
  localDir: string;
  /** Existing remote directory; it must not contain shell metacharacters. */
  remoteDir: string;
  target: RemoteTarget;
}

/**
 * Port for running commands on, and copying files to, a remote server over a
 * non-interactive, key-only channel.
 *
 * Secret contract: a secret (sudo password, Coolify admin password) travels
 * through `stdin` only. Implementations never put it in a process argument
 * list, an environment variable, a log line, an error message or a file.
 * Connection failures (changed host key, key rejected) throw explicit errors;
 * a remote command that exits non-zero resolves with its `exitCode`.
 *
 * The reference adapter drives the system OpenSSH client
 * (`src/deploy/adapters/openssh-remote-shell.adapter.ts`).
 */
export interface RemoteShellPort {
  run(options: RemoteRunOptions): Promise<RemoteRunResult>;
  upload(options: RemoteUploadOptions): Promise<void>;
}
