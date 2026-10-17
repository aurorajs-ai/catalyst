import type { BackupDestinationConfig, EnvironmentBackupsConfig } from './config.js';

export const BACKUP_DESTINATION_TYPES = ['s3', 'azure', 'gcs', 'sftp', 'ftps'] as const;

export type BackupDestinationType = (typeof BACKUP_DESTINATION_TYPES)[number];

/** What a copy holds: the database dump and the uploads volumes, or the volumes alone. */
export type BackupContents = 'db+files' | 'files';

interface Common {
  encryption: boolean;
  path: string;
}

/** A validated destination: only the fields of its type. */
export type BackupDestination = Common &
  (
    | { account: string; container: string; type: 'azure' }
    | { bucket: string; endpoint: string; region: string; type: 's3' }
    | { bucket: string; type: 'gcs' }
    | { host: string; hostKey: string; port: number; type: 'sftp'; user: string }
    | { host: string; port: number; type: 'ftps'; user: string }
  );

export interface EnvironmentBackups {
  contents: BackupContents;
  retentionDays: number;
  schedule: string;
}

const DESTINATION_KEY = 'deployment.backups.destination';
const SSH_DEFAULT_PORT = 22;
const KEY_TYPES = ['ssh-ed25519', 'ecdsa-sha2-nistp256', 'ecdsa-sha2-nistp384', 'ecdsa-sha2-nistp521', 'ssh-rsa'];
const BASE64 = /^[\d+/A-Za-z]+={0,2}$/;
const CONTROL_CHARACTER = /\p{Cc}/u;

/** The YAML keys each type requires, besides `type`, `encryption` and, for sftp, `host_key`. */
const REQUIRED_FIELDS: Record<BackupDestinationType, Array<keyof BackupDestinationConfig>> = {
  azure: ['account', 'container', 'path'],
  ftps: ['host', 'port', 'user', 'path'],
  gcs: ['bucket', 'path'],
  s3: ['endpoint', 'bucket', 'region', 'path'],
  sftp: ['host', 'port', 'user', 'path'],
};

const YAML_KEYS: Partial<Record<keyof BackupDestinationConfig, string>> = { hostKey: 'host_key' };

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isValidPort(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 65_535;
}

function validateHostKey(config: BackupDestinationConfig, errors: string[]): void {
  const key = `${DESTINATION_KEY}.host_key`;
  const { hostKey } = config;

  if (!isNonEmptyString(hostKey)) {
    errors.push(
      `${key} is required for sftp: the line ssh-keyscan prints for the destination, verified once.`,
    );
    return;
  }

  const fields = hostKey.split(' ');
  const shape = `one line "<host> <key type> <base64 key>" with a key type of ${KEY_TYPES.join(', ')}`;
  if (
    CONTROL_CHARACTER.test(hostKey) ||
    fields.length !== 3 ||
    !KEY_TYPES.includes(fields[1]) ||
    !BASE64.test(fields[2])
  ) {
    errors.push(`${key} is not valid: ${shape} is required.`);
    return;
  }

  // Both are reported on their own keys; the pattern can only be judged with a valid pair.
  if (!isNonEmptyString(config.host) || !isValidPort(config.port)) {
    return;
  }

  const expected = config.port === SSH_DEFAULT_PORT ? config.host : `[${config.host}]:${config.port}`;
  if (fields[0] !== expected) {
    errors.push(`${key} is not valid: its host must be "${expected}" (the host and port of the destination).`);
  }
}

/** Validates the declared destination and returns it with only the fields of its type. */
export function validateBackupDestination(
  config: BackupDestinationConfig,
  errors: string[],
): BackupDestination | undefined {
  const before = errors.length;
  const accepted = BACKUP_DESTINATION_TYPES.join(', ');
  const type = config.type as BackupDestinationType | undefined;

  if (type === undefined) {
    errors.push(`${DESTINATION_KEY}.type is required. Accepted values: ${accepted}.`);
    return undefined;
  }

  if (!BACKUP_DESTINATION_TYPES.includes(type)) {
    errors.push(`${DESTINATION_KEY}.type "${String(type)}" is not valid. Accepted values: ${accepted}.`);
    return undefined;
  }

  for (const field of REQUIRED_FIELDS[type]) {
    const key = `${DESTINATION_KEY}.${YAML_KEYS[field] ?? field}`;

    if (field === 'port') {
      if (config.port === undefined) {
        errors.push(`${key} is required (an integer from 1-65535).`);
      } else if (!isValidPort(config.port)) {
        errors.push(`${key} "${String(config.port)}" is not valid: an integer from 1-65535 is required.`);
      }
    } else if (!isNonEmptyString(config[field])) {
      errors.push(`${key} is required.`);
    }
  }

  if (type === 'sftp') {
    validateHostKey(config, errors);
  }

  if (config.encryption !== undefined && typeof config.encryption !== 'boolean') {
    errors.push(`${DESTINATION_KEY}.encryption "${String(config.encryption)}" is not valid: true or false is required.`);
  }

  if (errors.length > before) {
    return undefined;
  }

  const common = { encryption: config.encryption ?? false, path: config.path! };

  switch (type) {
    case 'azure': {
      return { ...common, account: config.account!, container: config.container!, type };
    }

    case 'ftps': {
      return { ...common, host: config.host!, port: config.port!, type, user: config.user! };
    }

    case 'gcs': {
      return { ...common, bucket: config.bucket!, type };
    }

    case 's3': {
      return { ...common, bucket: config.bucket!, endpoint: config.endpoint!, region: config.region!, type };
    }

    case 'sftp': {
      return {
        ...common,
        host: config.host!,
        hostKey: config.hostKey!,
        port: config.port!,
        type,
        user: config.user!,
      };
    }
  }
}

/** Validates `environments.<env>.backups` and derives what the copy holds from the declared database. */
export function validateEnvironmentBackups(
  config: EnvironmentBackupsConfig,
  options: { database: boolean; destinationDeclared: boolean; prefix: string },
  errors: string[],
): EnvironmentBackups | undefined {
  const before = errors.length;
  const key = `${options.prefix}.backups`;
  const { retentionDays, schedule } = config;

  if (!options.destinationDeclared) {
    errors.push(`${key} is declared, but ${DESTINATION_KEY} is not. Declare ${DESTINATION_KEY}.`);
  }

  if (!isNonEmptyString(schedule)) {
    errors.push(`${key}.schedule is required (a systemd calendar expression, e.g. "*-*-* 03:00:00").`);
  } else if (CONTROL_CHARACTER.test(schedule)) {
    errors.push(`${key}.schedule is not valid: one line without control characters is required.`);
  }

  if (!Number.isInteger(retentionDays) || (retentionDays as number) < 1) {
    errors.push(`${key}.retention_days "${String(retentionDays)}" is not valid: an integer of at least 1 is required.`);
  }

  if (errors.length > before) {
    return undefined;
  }

  return {
    contents: options.database ? 'db+files' : 'files',
    retentionDays: retentionDays!,
    schedule: schedule!,
  };
}

function needsCoolify(key: string): string {
  return `${key} is declared, but backups need deployment.provider "coolify". Remove it, or switch the provider.`;
}

/** A `backups` declaration under Plesk would silently do nothing: it is an error naming the key. */
export function backupsUnderPlesk(
  deployment: { backups?: unknown },
  environments: Array<{ backups?: unknown; name: string }>,
): string[] {
  const errors = deployment.backups === undefined ? [] : [needsCoolify('deployment.backups')];

  for (const environment of environments) {
    if (environment.backups !== undefined) {
      errors.push(needsCoolify(`environments.${environment.name}.backups`));
    }
  }

  return errors;
}
