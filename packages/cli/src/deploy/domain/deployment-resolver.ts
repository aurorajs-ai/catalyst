import { closeSync, openSync, readSync } from 'node:fs';
import { homedir } from 'node:os';

import type {
  AuroraConfig,
  EnvironmentConfig,
  ServerConfig,
} from './config.js';

const PROVIDERS = ['plesk', 'coolify'] as const;
const DEFAULT_SSH_PORT = 22;
const PUTTY_KEY_MARKER = 'PuTTY-User-Key-File';
const EXACT_VERSION = /^\d+\.\d+\.\d+$/;
const REBOOT_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
// No template, quote or control characters: the admin values are templated by Ansible and written to .env.
const EMAIL_SHAPE =
  /^[^\s@{}'"`\p{Cc}]+@[^\s@.{}'"`\p{Cc}]+(?:\.[^\s@.{}'"`\p{Cc}]+)+$/u;
const ADMIN_USERNAME = /^[\w.-]+$/;
// Both end up in ssh/scp arguments: never a leading `-`, never a shell or option character.
const SSH_USER = /^[_a-z][\d_a-z.-]*$/;
const HOSTNAME_OR_IPV4 = /^[\dA-Za-z](?:[\dA-Za-z.-]*[\dA-Za-z])?$/;
const IPV6 = /^[\dA-Fa-f]*:[\dA-Fa-f:]*$/;
const IPV4_CIDR = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/;

export interface CoolifyServerTarget {
  admin: { email: string; username: string };
  automaticReboot: false | string;
  coolifyVersion: string;
  dockerAddressPool: string;
  host: string;
  port: number;
  privateKeyPath: string;
  user: string;
}

export type ResolvedDeployment =
  | { provider: 'coolify'; servers: CoolifyServerTarget[] }
  | { provider: 'plesk' };

/** Side effects of the resolver, injectable so tests need no real key files. */
export interface DeploymentResolverIo {
  homeDir: string;
  /** First bytes of the key file, or `undefined` when it does not exist. */
  readKeyHead(path: string): string | undefined;
}

function readKeyHeadFromDisk(path: string): string | undefined {
  let fd: number;
  try {
    fd = openSync(path, 'r');
  } catch {
    return undefined;
  }

  try {
    const buffer = Buffer.alloc(64);
    const bytesRead = readSync(fd, buffer, 0, buffer.length, 0);
    return buffer.toString('utf8', 0, bytesRead);
  } finally {
    closeSync(fd);
  }
}

const defaultIo = (): DeploymentResolverIo => ({
  homeDir: homedir(),
  readKeyHead: readKeyHeadFromDisk,
});

function isValidCidr(value: string): boolean {
  const match = IPV4_CIDR.exec(value);
  if (!match) {
    return false;
  }

  const octets = match.slice(1, 5).map(Number);
  return octets.every((octet) => octet <= 255) && Number(match[5]) <= 32;
}

function expandHome(path: string, homeDir: string): string {
  if (path === '~') {
    return homeDir;
  }

  return path.startsWith('~/') ? `${homeDir}${path.slice(1)}` : path;
}

function suggestedPemPath(path: string): string {
  return path.endsWith('.ppk') ? `${path.slice(0, -4)}.pem` : `${path}.pem`;
}

function validateDeployment(
  deployment: NonNullable<AuroraConfig['deployment']>,
  errors: string[],
): void {
  const { coolify, host } = deployment;

  if (!coolify?.version) {
    errors.push('deployment.coolify.version is required (exact version, e.g. "4.4.6").');
  } else if (!EXACT_VERSION.test(coolify.version)) {
    errors.push(
      `deployment.coolify.version "${coolify.version}" is not valid: an exact version such as "4.4.6" is required ("latest" and ranges are not accepted).`,
    );
  }

  if (!coolify?.admin?.username) {
    errors.push('deployment.coolify.admin.username is required.');
  } else if (!ADMIN_USERNAME.test(coolify.admin.username)) {
    errors.push(
      `deployment.coolify.admin.username "${coolify.admin.username}" is not valid: letters, digits, "_", "." and "-" only.`,
    );
  }

  if (!coolify?.admin?.email) {
    errors.push('deployment.coolify.admin.email is required.');
  } else if (!EMAIL_SHAPE.test(coolify.admin.email)) {
    errors.push(
      `deployment.coolify.admin.email "${coolify.admin.email}" is not valid: an address such as ops@example.com is required.`,
    );
  }

  const reboot = host?.automaticReboot;
  if (reboot === undefined) {
    errors.push('deployment.host.automatic_reboot is required ("HH:MM" or false).');
  } else if (
    reboot !== false &&
    !(typeof reboot === 'string' && REBOOT_TIME.test(reboot))
  ) {
    errors.push(
      `deployment.host.automatic_reboot "${String(reboot)}" is not valid: use a time as HH:MM (00:00-23:59) or false.`,
    );
  }

  const pool = host?.dockerAddressPool;
  if (!pool) {
    errors.push('deployment.host.docker_address_pool is required (IPv4 CIDR, e.g. 172.30.0.0/16).');
  } else if (!isValidCidr(pool)) {
    errors.push(
      `deployment.host.docker_address_pool "${pool}" is not valid: an IPv4 CIDR such as 172.30.0.0/16 is required.`,
    );
  }
}

/** Where the server was declared, so errors name the key the developer must edit. */
function serverKeyPath(
  config: AuroraConfig,
  envName: string,
  env: EnvironmentConfig,
): string {
  return env.server === config.server
    ? 'server'
    : `environments.${envName}.server`;
}

function validateKey(
  keyPath: string,
  prefix: string,
  io: DeploymentResolverIo,
  errors: string[],
): void {
  const head = io.readKeyHead(keyPath);

  if (head === undefined) {
    errors.push(`${prefix}.ssh.private_key: file not found: ${keyPath}`);
  } else if (head.startsWith(PUTTY_KEY_MARKER)) {
    errors.push(
      `${prefix}.ssh.private_key: ${keyPath} is a PuTTY key; the OpenSSH client cannot read it. Convert it with: puttygen ${keyPath} -O private-openssh -o ${suggestedPemPath(keyPath)}`,
    );
  }
}

function resolveServer(
  server: ServerConfig,
  prefix: string,
  io: DeploymentResolverIo,
  errors: string[],
): Pick<CoolifyServerTarget, 'host' | 'port' | 'privateKeyPath' | 'user'> | undefined {
  const before = errors.length;

  if (!server.host) {
    errors.push(`${prefix}.host is required.`);
  } else if (!HOSTNAME_OR_IPV4.test(server.host) && !IPV6.test(server.host)) {
    errors.push(
      `${prefix}.host "${server.host}" is not valid: a hostname or an IP address is required.`,
    );
  }

  if (!server.ssh?.user) {
    errors.push(`${prefix}.ssh.user is required.`);
  } else if (!SSH_USER.test(server.ssh.user)) {
    errors.push(
      `${prefix}.ssh.user "${server.ssh.user}" is not valid: a login name (lowercase letters, digits, "_", "." and "-", not starting with a digit or "-") is required.`,
    );
  }

  const port = server.ssh?.port;
  if (
    port !== undefined &&
    !(Number.isInteger(port) && port >= 1 && port <= 65_535)
  ) {
    errors.push(
      `${prefix}.ssh.port "${String(port)}" is not valid: an integer from 1-65535 is required.`,
    );
  }

  const rawKey = server.ssh?.privateKey;
  if (rawKey) {
    validateKey(expandHome(rawKey, io.homeDir), prefix, io, errors);
  } else {
    errors.push(`${prefix}.ssh.private_key is required (path to an OpenSSH private key).`);
  }

  if (errors.length > before) {
    return undefined;
  }

  return {
    host: server.host,
    port: server.ssh!.port ?? DEFAULT_SSH_PORT,
    privateKeyPath: expandHome(rawKey!, io.homeDir),
    user: server.ssh!.user!,
  };
}

/**
 * Validates the `deployment` declaration for `provision` and returns what the
 * chosen provider needs. Every problem is collected into one error so the
 * developer fixes the file once. Nothing here infers a value: `ssh.port` is the
 * only default.
 */
export function resolveDeployment(
  config: AuroraConfig,
  envNames: string[],
  io: DeploymentResolverIo = defaultIo(),
): ResolvedDeployment {
  const provider = config.deployment?.provider;

  if (!PROVIDERS.includes(provider as (typeof PROVIDERS)[number])) {
    const found = provider ? ` (found "${provider}")` : '';
    throw new Error(
      `deployment.provider is required${found}. Accepted values: ${PROVIDERS.join(', ')}. Plesk projects: add "deployment: { provider: plesk }" to aurora.yaml.`,
    );
  }

  if (provider === 'plesk') {
    return { provider: 'plesk' };
  }

  const errors: string[] = [];
  validateDeployment(config.deployment!, errors);

  const servers = new Map<string, CoolifyServerTarget>();
  const { coolify, host } = config.deployment!;

  for (const envName of envNames) {
    const env = config.environments.get(envName)!;
    const resolved = resolveServer(
      env.server,
      serverKeyPath(config, envName, env),
      io,
      errors,
    );

    if (!resolved) {
      continue;
    }

    const key = `${resolved.host}:${resolved.port}`;
    if (!servers.has(key)) {
      servers.set(key, {
        ...resolved,
        admin: {
          email: coolify?.admin?.email ?? '',
          username: coolify?.admin?.username ?? '',
        },
        automaticReboot: host?.automaticReboot as false | string,
        coolifyVersion: coolify?.version ?? '',
        dockerAddressPool: host?.dockerAddressPool ?? '',
      });
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Invalid deployment configuration:\n${errors.map((error) => `  - ${error}`).join('\n')}`,
    );
  }

  return { provider: 'coolify', servers: [...servers.values()] };
}
