const DEFAULT_SSH_PORT = 22;

/**
 * Builds the `known_hosts` content CI trusts, from the server's
 * `/etc/ssh/ssh_host_*_key.pub` files. The key comments are dropped, and the
 * host is bracketed with its port when the port is not 22 (OpenSSH's format).
 */
export function buildKnownHosts(options: {
  host: string;
  /** Raw contents of the server's host public key files. */
  hostKeys: string[];
  port: number;
}): string {
  const qualified =
    options.port === DEFAULT_SSH_PORT
      ? options.host
      : `[${options.host}]:${options.port}`;

  const lines = options.hostKeys
    .flatMap((content) => content.split('\n'))
    .map((line) => line.trim().split(/\s+/))
    .filter(([type, key]) => type && key)
    .map(([type, key]) => `${qualified} ${type} ${key}`);

  if (lines.length === 0) {
    throw new Error(`The server ${options.host} returned no host key.`);
  }

  return lines.join('\n');
}
