import type { RemoteTarget } from '../ports/remote-shell.port.js';

const SAFE_WORD = /^[\w%+,./:=@-]+$/;

/**
 * Fixed options of every connection. Offering only publickey means a successful
 * connection proves key login; `accept-new` records an unknown host key and
 * refuses a changed one.
 */
const CONNECTION_OPTIONS = [
  'BatchMode=yes',
  'IdentitiesOnly=yes',
  'PreferredAuthentications=publickey',
  'PasswordAuthentication=no',
  'StrictHostKeyChecking=accept-new',
];

export interface SshInvocation {
  args: string[];
  command: 'ssh';
  stdin?: string;
}

/**
 * Quotes one argument for the POSIX shell on the server. `ssh` joins its
 * remote arguments into a single shell line, so every argument must survive
 * that parse as exactly one word.
 */
export function quoteRemoteArg(arg: string): string {
  if (SAFE_WORD.test(arg)) {
    return arg;
  }

  return `'${arg.replaceAll("'", String.raw`'\''`)}'`;
}

function connectionArgs(target: RemoteTarget, portFlag: '-P' | '-p'): string[] {
  return [
    ...CONNECTION_OPTIONS.flatMap((option) => ['-o', option]),
    '-i',
    target.privateKeyPath,
    portFlag,
    String(target.port),
  ];
}

/**
 * Builds the `ssh` invocation for one remote command. `stdin` is passed through
 * untouched and is never part of `args`.
 */
export function buildSshInvocation(options: {
  argv: string[];
  stdin?: string;
  target: RemoteTarget;
}): SshInvocation {
  const { argv, stdin, target } = options;

  return {
    args: [
      ...connectionArgs(target, '-p'),
      // `--` ends the options, so a destination can never be read as one.
      '--',
      `${target.user}@${target.host}`,
      argv.map((arg) => quoteRemoteArg(arg)).join(' '),
    ],
    command: 'ssh',
    stdin,
  };
}

/** scp reads `user@host:dir` up to the first colon, so an IPv6 host needs brackets. */
function scpHost(host: string): string {
  return host.includes(':') ? `[${host}]` : host;
}

export function buildScpArgs(options: {
  localDir: string;
  remoteDir: string;
  target: RemoteTarget;
}): string[] {
  const { localDir, remoteDir, target } = options;

  return [
    '-r',
    ...connectionArgs(target, '-P'),
    '--',
    localDir,
    `${target.user}@${scpHost(target.host)}:${remoteDir}`,
  ];
}

/**
 * Translates the stderr of a failed connection into an actionable message, or
 * `undefined` when the text is not a connection failure (a remote command's
 * own error).
 */
export function describeSshFailure(
  stderr: string,
  target: RemoteTarget,
): string | undefined {
  if (
    stderr.includes('REMOTE HOST IDENTIFICATION HAS CHANGED') ||
    stderr.includes('Host key verification failed')
  ) {
    return `The host key of ${target.host} differs from the one recorded on a previous run; the connection was refused. Verify that this is the right server before changing known_hosts.`;
  }

  if (/Permission denied \(publickey|incorrect passphrase/i.test(stderr)) {
    return `Key login to ${target.user}@${target.host} failed. If the key has a passphrase, load it first with: ssh-add ${target.privateKeyPath}. Otherwise check that its public key is authorized for ${target.user}.`;
  }

  return undefined;
}
