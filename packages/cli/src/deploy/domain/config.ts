import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

import type { DatabaseType, DnsRecordType } from './model.js';

interface RawTargetConfig {
  database?: { name: string; type: string; user: string };
  dir?: string;
  dns_record_type?: string;
  dns_value?: string;
  dns_zone?: string;
  domain?: string;
  dot_env_enc?: string;
  env_configuration?: string;
  ftp_login?: string;
  redis?: boolean;
  startup_file?: string;
}

interface RawSshConfig {
  port?: number;
  private_key?: string;
  user?: string;
}

interface RawServerConfig {
  host: string;
  plan: string;
  ssh?: RawSshConfig;
}

interface RawBackupDestinationConfig {
  account?: string;
  bucket?: string;
  container?: string;
  encryption?: boolean;
  endpoint?: string;
  host?: string;
  host_key?: string;
  path?: string;
  port?: number;
  region?: string;
  type?: string;
  user?: string;
}

interface RawBackupsConfig {
  retention_days?: number;
  schedule?: string;
}

interface RawDeploymentConfig {
  backups?: { destination?: RawBackupDestinationConfig };
  coolify?: {
    admin?: { email?: string; username?: string };
    version?: string;
  };
  dns?: { provider?: string };
  host?: {
    automatic_reboot?: boolean | string;
    docker_address_pool?: string;
  };
  provider?: string;
}

interface RawEnvironmentConfig {
  back?: RawTargetConfig;
  backups?: null | RawBackupsConfig;
  front?: RawTargetConfig;
  server?: RawServerConfig;
  source?: string;
}

interface RawSheetsConfig {
  bounded_contexts: Record<
    string,
    {
      description?: string;
      spreadsheet_id: string;
    }
  >;
}

interface RawConfig {
  deployment?: RawDeploymentConfig;
  environments: Record<string, RawEnvironmentConfig>;
  project: { email?: string; name: string; repo: string };
  server: RawServerConfig;
  sheets?: RawSheetsConfig;
}

export interface TargetConfig {
  database?: { name: string; type: DatabaseType; user: string };
  dir?: string;
  dnsRecordType: DnsRecordType;
  dnsValue?: string;
  /** Plesk requires it; the Coolify provider only with `deployment.dns.provider`. */
  dnsZone?: string;
  /** Plesk requires it; optional for the Coolify provider (Coolify generates one). */
  domain?: string;
  dotEnvEnc?: string;
  envConfiguration?: string;
  ftpLogin?: string;
  /** Coolify only: `true` creates a Redis database. Not validated here. */
  redis?: boolean;
  startupFile?: string;
}

export interface SshConfig {
  port?: number;
  privateKey?: string;
  user?: string;
}

export interface ServerConfig {
  host: string;
  /** Plesk only: the Coolify provider declares no plan. */
  plan: string;
  ssh?: SshConfig;
}

export interface CoolifyAdminConfig {
  email?: string;
  username?: string;
}

export interface CoolifyConfig {
  admin?: CoolifyAdminConfig;
  version?: string;
}

export interface DnsConfig {
  provider?: string;
}

export interface HostConfig {
  automaticReboot?: boolean | string;
  dockerAddressPool?: string;
}

/** Unvalidated destination of the backups: `resolveDeployment` enforces the fields of each `type`. */
export interface BackupDestinationConfig {
  account?: string;
  bucket?: string;
  container?: string;
  encryption?: boolean;
  endpoint?: string;
  host?: string;
  /** `sftp` only: the `ssh-keyscan` line of the destination's host key. */
  hostKey?: string;
  path?: string;
  port?: number;
  region?: string;
  type?: string;
  user?: string;
}

export interface EnvironmentBackupsConfig {
  retentionDays?: number;
  /** A systemd calendar expression. */
  schedule?: string;
}

/**
 * Unvalidated `deployment` section. Every key is optional here so commands that
 * do not provision (`sheets`, `deploy`, ...) load any file; `resolveDeployment`
 * enforces what `provision` requires.
 */
export interface DeploymentConfig {
  backups?: { destination?: BackupDestinationConfig };
  coolify?: CoolifyConfig;
  /** Optional: without a DNS provider the CLI never touches DNS. */
  dns?: DnsConfig;
  host?: HostConfig;
  provider?: string;
}

export interface EnvironmentConfig {
  back?: TargetConfig;
  /** Present when the environment declares `backups`, even an empty block. */
  backups?: EnvironmentBackupsConfig;
  front?: TargetConfig;
  server: ServerConfig;
  source: string;
}

export interface BoundedContextConfig {
  description?: string;
  spreadsheetId: string;
}

export interface SheetsConfig {
  boundedContexts: Record<string, BoundedContextConfig>;
}

export interface AuroraConfig {
  deployment?: DeploymentConfig;
  environments: Map<string, EnvironmentConfig>;
  project: { email?: string; name: string; repo: string };
  server: ServerConfig;
  sheets?: SheetsConfig;
}

function parseServerConfig(raw: RawServerConfig): ServerConfig {
  const server: ServerConfig = {
    host: raw.host,
    plan: raw.plan,
  };

  if (raw.ssh) {
    server.ssh = {
      port: raw.ssh.port,
      privateKey: raw.ssh.private_key,
      user: raw.ssh.user,
    };
  }

  return server;
}

function parseBackupDestination(raw: RawBackupDestinationConfig): BackupDestinationConfig {
  return {
    account: raw.account,
    bucket: raw.bucket,
    container: raw.container,
    encryption: raw.encryption,
    endpoint: raw.endpoint,
    host: raw.host,
    hostKey: raw.host_key,
    path: raw.path,
    port: raw.port,
    region: raw.region,
    type: raw.type,
    user: raw.user,
  };
}

function parseDeploymentConfig(raw: RawDeploymentConfig): DeploymentConfig {
  return {
    backups: raw.backups && {
      destination: raw.backups.destination && parseBackupDestination(raw.backups.destination),
    },
    coolify: raw.coolify && {
      admin: raw.coolify.admin && {
        email: raw.coolify.admin.email,
        username: raw.coolify.admin.username,
      },
      version: raw.coolify.version,
    },
    dns: raw.dns && { provider: raw.dns.provider },
    host: raw.host && {
      automaticReboot: raw.host.automatic_reboot,
      dockerAddressPool: raw.host.docker_address_pool,
    },
    provider: raw.provider,
  };
}

function parseTargetConfig(raw: RawTargetConfig): TargetConfig {
  const target: TargetConfig = {
    dir: raw.dir,
    dnsRecordType: (raw.dns_record_type ?? 'A') as DnsRecordType,
    dnsValue: raw.dns_value,
    dnsZone: raw.dns_zone,
    domain: raw.domain,
    dotEnvEnc: raw.dot_env_enc,
    envConfiguration: raw.env_configuration,
    ftpLogin: raw.ftp_login,
    redis: raw.redis,
    startupFile: raw.startup_file,
  };

  if (raw.database) {
    target.database = {
      name: raw.database.name,
      type: raw.database.type as DatabaseType,
      user: raw.database.user,
    };
  }

  return target;
}

export function loadConfig(configPath: string): AuroraConfig {
  if (!existsSync(configPath)) {
    throw new Error(`Config file not found: ${configPath}`);
  }

  const raw: RawConfig = parse(readFileSync(configPath, 'utf8'));

  if (!raw.environments || Object.keys(raw.environments).length === 0) {
    throw new Error(
      'Config error: "environments" block is required with at least one environment.',
    );
  }

  const server = parseServerConfig(raw.server);

  const config: AuroraConfig = {
    environments: new Map(),
    project: {
      email: raw.project.email,
      name: raw.project.name,
      repo: raw.project.repo,
    },
    server,
  };

  if (raw.deployment) {
    config.deployment = parseDeploymentConfig(raw.deployment);
  }

  if (raw.sheets?.bounded_contexts) {
    const boundedContexts: Record<string, BoundedContextConfig> = {};
    for (const [name, rawBc] of Object.entries(raw.sheets.bounded_contexts)) {
      boundedContexts[name] = {
        description: rawBc.description,
        spreadsheetId: rawBc.spreadsheet_id,
      };
    }

    config.sheets = { boundedContexts };
  }

  for (const [envName, rawEnv] of Object.entries(raw.environments)) {
    const envServer = rawEnv.server
      ? parseServerConfig(rawEnv.server)
      : server;

    const envConfig: EnvironmentConfig = {
      server: envServer,
      source: rawEnv.source ?? 'main',
    };

    if (rawEnv.back) {
      envConfig.back = parseTargetConfig(rawEnv.back);
    }

    if (rawEnv.backups !== undefined) {
      envConfig.backups = {
        retentionDays: rawEnv.backups?.retention_days,
        schedule: rawEnv.backups?.schedule,
      };
    }

    if (rawEnv.front) {
      envConfig.front = parseTargetConfig(rawEnv.front);
    }

    config.environments.set(envName, envConfig);
  }

  return config;
}
