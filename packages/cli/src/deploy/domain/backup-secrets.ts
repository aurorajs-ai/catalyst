import type { BackupDestination } from './backup-declaration.js';

export type BackupCredentials =
  | { accessKey: string; secretKey: string; type: 's3' }
  | { key: string; type: 'azure' }
  | { password: string; type: 'ftps' }
  | { password: string; type: 'sftp' }
  | { privateKey: string; type: 'sftp' }
  | { serviceAccountJson: string; type: 'gcs' };

/** The destination secrets of one `provision` run. They live in memory and travel only on stdin. */
export interface BackupDestinationSecrets {
  credentials: BackupCredentials;
  /** Present exactly when the destination declares `encryption: true`. */
  encryptionPassword?: string;
}

/** The environment and the file system, injectable so the reads can be tested. */
export interface BackupSecretsIo {
  env: Record<string, string | undefined>;
  readFile(path: string): string;
}

const SFTP_PASSWORD = 'CATALYST_BACKUP_SFTP_PASSWORD';
const SFTP_KEY_FILE = 'CATALYST_BACKUP_SFTP_KEY_FILE';
const GCS_FILE = 'CATALYST_BACKUP_GCS_CREDENTIALS_FILE';
const ENCRYPTION_PASSWORD = 'CATALYST_BACKUP_ENCRYPTION_PASSWORD';

/**
 * Reads exactly the variables the declared type needs, collecting every problem into one error.
 * No error carries a value or a file's content: only variable names and paths.
 */
export function readDestinationSecrets(
  destination: BackupDestination,
  io: BackupSecretsIo,
): BackupDestinationSecrets {
  const { type } = destination;
  const missing: string[] = [];
  const problems: string[] = [];

  const variable = (name: string): string | undefined => {
    const value = io.env[name];
    if (!value) {
      missing.push(name);
    }

    return value || undefined;
  };

  const file = (name: string, path: string): string | undefined => {
    try {
      return io.readFile(path);
    } catch {
      problems.push(`${name}: cannot read the file "${path}" (backup destination type ${type}).`);
      return undefined;
    }
  };

  const credentials = readCredentials();

  let encryptionPassword: string | undefined;
  if (destination.encryption) {
    encryptionPassword = variable(ENCRYPTION_PASSWORD);
  }

  if (missing.length > 0) {
    problems.unshift(
      `Missing environment variables for the backup destination of type ${type}: ${missing.join(', ')}\nExport them in your shell before running provision.`,
    );
  }

  if (problems.length > 0 || !credentials) {
    throw new Error(problems.join('\n'));
  }

  return { credentials, ...(encryptionPassword && { encryptionPassword }) };

  function readCredentials(): BackupCredentials | undefined {
    switch (destination.type) {
      case 'azure': {
        const key = variable('CATALYST_BACKUP_AZURE_KEY');
        return key ? { key, type: 'azure' } : undefined;
      }

      case 'ftps': {
        const password = variable('CATALYST_BACKUP_FTPS_PASSWORD');
        return password ? { password, type: 'ftps' } : undefined;
      }

      case 'gcs': {
        return readGcs();
      }

      case 's3': {
        const accessKey = variable('CATALYST_BACKUP_S3_ACCESS_KEY');
        const secretKey = variable('CATALYST_BACKUP_S3_SECRET_KEY');
        return accessKey && secretKey ? { accessKey, secretKey, type: 's3' } : undefined;
      }

      case 'sftp': {
        return readSftp();
      }
    }
  }

  function readGcs(): BackupCredentials | undefined {
    const path = variable(GCS_FILE);
    const content = path ? file(GCS_FILE, path) : undefined;
    if (!path || content === undefined) {
      return undefined;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      problems.push(`${GCS_FILE}: "${path}" is not valid JSON.`);
      return undefined;
    }

    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      problems.push(`${GCS_FILE}: "${path}" must hold a JSON object (a service-account key).`);
      return undefined;
    }

    return { serviceAccountJson: content, type: 'gcs' };
  }

  function readSftp(): BackupCredentials | undefined {
    const password = io.env[SFTP_PASSWORD] || undefined;
    const keyFile = io.env[SFTP_KEY_FILE] || undefined;

    if (password && keyFile) {
      problems.push(
        `${SFTP_PASSWORD} and ${SFTP_KEY_FILE} are both set: the backup destination of type sftp takes exactly one.`,
      );
      return undefined;
    }

    if (password) {
      return { password, type: 'sftp' };
    }

    if (!keyFile) {
      missing.push(`${SFTP_PASSWORD} or ${SFTP_KEY_FILE}`);
      return undefined;
    }

    const privateKey = file(SFTP_KEY_FILE, keyFile);
    return privateKey === undefined ? undefined : { privateKey, type: 'sftp' };
  }
}
