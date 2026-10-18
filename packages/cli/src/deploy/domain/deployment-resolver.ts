import { closeSync, openSync, readSync } from 'node:fs';
import { homedir } from 'node:os';

import type {
  AuroraConfig,
  EnvironmentConfig,
  ServerConfig,
  TargetConfig,
} from './config.js';
import type { DatabaseType } from './model.js';

import {
  type BackupDestination,
  backupsUnderPlesk,
  type EnvironmentBackups,
  validateBackupDestination,
  validateEnvironmentBackups,
} from './backup-declaration.js';
import { isName } from './deploy-identity.js';

const PROVIDERS = ['plesk', 'coolify'] as const;
const DNS_PROVIDERS = ['ionos'] as const;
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
// Environment names reach the forced command, server file names and GitHub secret names.
const ENVIRONMENT_NAME = /^[a-z][\da-z-]*$/;
const DATABASE_IDENTIFIER = /^\w+$/;
const REPO_SLUG = /^[\dA-Za-z][\dA-Za-z-]*\/[\w.-]+$/;
const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const IPV4_CIDR = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/;

export interface CoolifyBackTarget {
  database?: { name: string; type: DatabaseType; user: string };
  /** Directory of the backend project, holding the encrypted file and the OAuth keys. */
  dir: string;
  dnsZone?: string;
  domain?: string;
  /** Encrypted runtime-configuration file, relative to `dir`. */
  dotEnvEnc: string;
  /** `ghcr.io/<project.repo>/backend`, lowercased. */
  image: string;
  redis: boolean;
}

export interface CoolifyFrontTarget {
  dnsZone?: string;
  domain?: string;
  envConfiguration: string;
  /** `ghcr.io/<project.repo>/frontend`, lowercased. */
  image: string;
}

/** One environment of a Coolify project: what the application layer provisions. */
export interface CoolifyEnvironmentTarget {
  back: CoolifyBackTarget;
  /** Present only when the environment declares `backups`. */
  backups?: EnvironmentBackups;
  front: CoolifyFrontTarget;
  name: string;
  project: { name: string; repo: string };
  /** The server that hosts the environment: where the application layer connects. */
  server: ServerAddress;
  source: string;
}

export interface ServerAddress {
  host: string;
  port: number;
  privateKeyPath: string;
  user: string;
}

export interface CoolifyServerTarget {
  admin: { email: string; username: string };
  automaticReboot: false | string;
  coolifyVersion: string;
  dockerAddressPool: string;
  /** The environments hosted on this server, in declaration order. */
  environments: CoolifyEnvironmentTarget[];
  host: string;
  port: number;
  privateKeyPath: string;
  user: string;
}

export type ResolvedDeployment =
  | {
      /** Present only when `deployment.backups.destination` is declared. */
      backupDestination?: BackupDestination;
      dnsProvider: 'ionos' | undefined;
      provider: 'coolify';
      servers: CoolifyServerTarget[];
    }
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

function isIpv4(value: string): boolean {
  const match = IPV4.exec(value);
  return match !== null && match.slice(1).every((octet) => Number(octet) <= 255);
}

function validateDeployment(
  deployment: NonNullable<AuroraConfig['deployment']>,
  errors: string[],
): void {
  const { coolify, dns, host } = deployment;

  if (
    dns?.provider !== undefined &&
    !DNS_PROVIDERS.includes(dns.provider as (typeof DNS_PROVIDERS)[number])
  ) {
    errors.push(
      `deployment.dns.provider "${dns.provider}" is not valid. Accepted values: ${DNS_PROVIDERS.join(', ')}.`,
    );
  }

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

function validateProject(
  project: AuroraConfig['project'],
  errors: string[],
): void {
  // With the environment it forms the deploy identity `<project>.<env>` (files, token, key comment).
  if (!isName(project.name ?? '')) {
    errors.push(`project.name "${project.name ?? ''}" is not valid: it must match ^[a-z][a-z0-9-]*$.`);
  }

  if (!REPO_SLUG.test(project.repo ?? '')) {
    errors.push(
      `project.repo "${project.repo ?? ''}" is not valid: an "owner/name" GitHub repository is required.`,
    );
  }
}

function validateDatabase(
  database: NonNullable<TargetConfig['database']>,
  prefix: string,
  errors: string[],
): void {
  if (database.type !== 'postgresql') {
    errors.push(
      `${prefix}.database.type "${String(database.type)}" is not supported by the coolify provider. Accepted value: postgresql.`,
    );
  }

  for (const key of ['name', 'user'] as const) {
    if (!DATABASE_IDENTIFIER.test(database[key] ?? '')) {
      errors.push(
        `${prefix}.database.${key} "${database[key] ?? ''}" is not valid: letters, digits and "_" only.`,
      );
    }
  }
}

/** Validates one target of one environment, and rejects a zone that no DNS provider will use. */
function validateTarget(
  target: TargetConfig,
  prefix: string,
  dnsDeclared: boolean,
  errors: string[],
): void {
  if (!dnsDeclared && target.dnsZone !== undefined) {
    errors.push(
      `${prefix}.dns_zone is declared, but deployment.dns.provider is not. Declare deployment.dns.provider, or remove dns_zone.`,
    );
  }

  if (dnsDeclared && target.domain && !target.dnsZone) {
    errors.push(
      `${prefix}.dns_zone is required: ${prefix}.domain is declared and deployment.dns.provider is set.`,
    );
  }
}

function resolveEnvironment(
  config: AuroraConfig,
  envName: string,
  env: EnvironmentConfig,
  server: ServerAddress | undefined,
  errors: string[],
): CoolifyEnvironmentTarget | undefined {
  const before = errors.length;
  const prefix = `environments.${envName}`;
  const dnsDeclared = config.deployment?.dns?.provider !== undefined;
  const { back, front } = env;

  if (!ENVIRONMENT_NAME.test(envName)) {
    errors.push(
      `Environment name "${envName}" is not valid: it must match ^[a-z][a-z0-9-]*$.`,
    );
  }

  if (!back) {
    errors.push(`${prefix}.back is required.`);
  }

  if (!front) {
    errors.push(`${prefix}.front is required.`);
  }

  if (back) {
    validateTarget(back, `${prefix}.back`, dnsDeclared, errors);

    if (back.database) {
      validateDatabase(back.database, `${prefix}.back`, errors);
    }

    if (back.redis !== undefined && typeof back.redis !== 'boolean') {
      errors.push(
        `${prefix}.back.redis "${String(back.redis)}" is not valid: true or false is required.`,
      );
    }
  }

  if (front) {
    validateTarget(front, `${prefix}.front`, dnsDeclared, errors);
  }

  if (dnsDeclared && !isIpv4(env.server.host ?? '')) {
    const message = `${serverKeyPath(config, envName, env)}.host "${env.server.host}" is not valid with deployment.dns.provider: the DNS record is an A record, so an IPv4 address is required.`;
    if (!errors.includes(message)) {
      errors.push(message);
    }
  }

  let backups: EnvironmentBackups | undefined;
  if (env.backups !== undefined) {
    backups = validateEnvironmentBackups(
      env.backups,
      {
        database: Boolean(back?.database),
        destinationDeclared: config.deployment?.backups?.destination !== undefined,
        prefix,
      },
      errors,
    );
  }

  if (errors.length > before || !back || !front || !server) {
    return undefined;
  }

  const repo = config.project.repo.toLowerCase();

  return {
    back: {
      database: back.database,
      dir: back.dir ?? 'backend',
      dnsZone: back.dnsZone,
      domain: back.domain,
      dotEnvEnc: back.dotEnvEnc ?? `.env.${envName}.enc`,
      image: `ghcr.io/${repo}/backend`,
      redis: back.redis ?? false,
    },
    front: {
      dnsZone: front.dnsZone,
      domain: front.domain,
      envConfiguration: front.envConfiguration ?? envName,
      image: `ghcr.io/${repo}/frontend`,
    },
    ...(backups && { backups }),
    name: envName,
    project: { name: config.project.name, repo: config.project.repo },
    server,
    source: env.source,
  };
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

function assertNoBackupsUnderPlesk(config: AuroraConfig, envNames: string[]): void {
  const errors = backupsUnderPlesk(
    config.deployment!,
    envNames.map((name) => ({ backups: config.environments.get(name)?.backups, name })),
  );

  if (errors.length > 0) {
    throw new Error(
      `Invalid deployment configuration:\n${errors.map((error) => `  - ${error}`).join('\n')}`,
    );
  }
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
    assertNoBackupsUnderPlesk(config, envNames);

    return { provider: 'plesk' };
  }

  const errors: string[] = [];
  validateDeployment(config.deployment!, errors);
  const declaredDestination = config.deployment!.backups?.destination;
  const backupDestination = declaredDestination && validateBackupDestination(declaredDestination, errors);
  validateProject(config.project, errors);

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

    const environment = resolveEnvironment(config, envName, env, resolved, errors);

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
        environments: [],
      });
    }

    if (environment) {
      servers.get(key)!.environments.push(environment);
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Invalid deployment configuration:\n${errors.map((error) => `  - ${error}`).join('\n')}`,
    );
  }

  return {
    ...(backupDestination && { backupDestination }),
    dnsProvider: config.deployment!.dns?.provider as 'ionos' | undefined,
    provider: 'coolify',
    servers: [...servers.values()],
  };
}
