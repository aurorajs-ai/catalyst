import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

import type { DatabaseType, DnsRecordType } from './model.js';

// ─── Raw YAML shape ─────────────────────────────────────────────────

interface RawTargetConfig {
  database?: { name: string; type: string; user: string };
  dir?: string;
  dns_record_type?: string;
  dns_value?: string;
  dns_zone: string;
  domain: string;
  dot_env_enc?: string;
  env_configuration?: string;
  ftp_login?: string;
  startup_file?: string;
}

interface RawServerConfig {
  host: string;
  plan: string;
}

interface RawEnvironmentConfig {
  back?: RawTargetConfig;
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
  environments: Record<string, RawEnvironmentConfig>;
  project: { email?: string; name: string; repo: string };
  server: RawServerConfig;
  sheets?: RawSheetsConfig;
}

// ─── Typed config ───────────────────────────────────────────────────

export interface TargetConfig {
  database?: { name: string; type: DatabaseType; user: string };
  dir?: string;
  dnsRecordType: DnsRecordType;
  dnsValue?: string;
  dnsZone: string;
  domain: string;
  dotEnvEnc?: string;
  envConfiguration?: string;
  ftpLogin?: string;
  startupFile?: string;
}

export interface ServerConfig {
  host: string;
  plan: string;
}

export interface EnvironmentConfig {
  back?: TargetConfig;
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
  environments: Map<string, EnvironmentConfig>;
  project: { email?: string; name: string; repo: string };
  server: ServerConfig;
  sheets?: SheetsConfig;
}

// ─── Helpers ────────────────────────────────────────────────────────

function parseServerConfig(raw: RawServerConfig): ServerConfig {
  return {
    host: raw.host,
    plan: raw.plan,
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

// ─── Loader ─────────────────────────────────────────────────────────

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

  // Parse optional sheets config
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

    if (rawEnv.front) {
      envConfig.front = parseTargetConfig(rawEnv.front);
    }

    config.environments.set(envName, envConfig);
  }

  return config;
}
