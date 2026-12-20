import type { BackupDestination } from './backup-declaration.ts';
import type { BackupDestinationSecrets } from './backup-secrets.ts';

import { isName } from './deploy-identity.ts';

type Entries = Array<[key: string, value: string]>;

const KNOWN_HOSTS_DIR = '/etc/catalyst/backup';

/** The server file the `backup` role writes with the declared host key. */
export function knownHostsPath(project: string): string {
  return `${KNOWN_HOSTS_DIR}/${project}.known_hosts`;
}

/** Where the copies live inside the backend: the bucket or container, when the type has one, then `path`. */
function remotePath(destination: BackupDestination): string {
  switch (destination.type) {
    case 'azure': {
      return `${destination.container}/${destination.path.replace(/^\/+/, '')}`;
    }

    case 'ftps':
    case 'sftp': {
      return destination.path;
    }

    case 'gcs':
    case 's3': {
      return `${destination.bucket}/${destination.path.replace(/^\/+/, '')}`;
    }
  }
}

/**
 * The signature algorithms rclone may negotiate for the declared host key: its own type, except an
 * `ssh-rsa` key, whose type names the SHA-1 signature current OpenSSH refuses. The same RSA key
 * signs as `rsa-sha2-*`. rclone reads the list space separated (a comma makes it one name).
 */
function hostKeyAlgorithms(hostKey: string): string {
  const keyType = hostKey.split(' ')[1];

  return keyType === 'ssh-rsa' ? 'rsa-sha2-512 rsa-sha2-256' : keyType;
}

function mismatch(credentials: string, destination: string): Error {
  return new Error(`The ${credentials} credentials do not match the ${destination} backup destination.`);
}

function baseEntries(destination: BackupDestination, secrets: BackupDestinationSecrets, project: string): Entries {
  const { credentials } = secrets;

  switch (destination.type) {
    case 'azure': {
      if (credentials.type !== 'azure') {
        throw mismatch(credentials.type, destination.type);
      }

      return [
        ['type', 'azureblob'],
        ['account', destination.account],
        ['key', credentials.key],
      ];
    }

    case 'ftps': {
      if (credentials.type !== 'ftps') {
        throw mismatch(credentials.type, destination.type);
      }

      return [
        ['type', 'ftp'],
        ['host', destination.host],
        ['port', String(destination.port)],
        ['user', destination.user],
        ['pass', credentials.password],
        ['explicit_tls', 'true'],
      ];
    }

    case 'gcs': {
      if (credentials.type !== 'gcs') {
        throw mismatch(credentials.type, destination.type);
      }

      return [
        ['type', 'google cloud storage'],
        ['service_account_credentials', JSON.stringify(JSON.parse(credentials.serviceAccountJson))],
        ['bucket_policy_only', 'true'],
      ];
    }

    case 's3': {
      if (credentials.type !== 's3') {
        throw mismatch(credentials.type, destination.type);
      }

      return [
        ['type', 's3'],
        ['provider', 'Other'],
        ['endpoint', destination.endpoint],
        ['region', destination.region],
        ['access_key_id', credentials.accessKey],
        ['secret_access_key', credentials.secretKey],
        ['no_check_bucket', 'true'],
      ];
    }

    case 'sftp': {
      if (credentials.type !== 'sftp') {
        throw mismatch(credentials.type, destination.type);
      }

      const login: Entries =
        'password' in credentials
          ? [['pass', credentials.password]]
          : [['key_pem', credentials.privateKey.trim().split(/\r?\n/).join(String.raw`\n`)]];

      return [
        ['type', 'sftp'],
        ['host', destination.host],
        ['port', String(destination.port)],
        ['user', destination.user],
        ...login,
        ['known_hosts_file', knownHostsPath(project)],
        // The server offers several key types: without this rclone negotiates one the file lacks.
        ['host_key_algorithms', hostKeyAlgorithms(destination.hostKey)],
      ];
    }
  }
}

function usedRemoteEntries(
  destination: BackupDestination,
  secrets: BackupDestinationSecrets,
  project: string,
): Entries {
  const remote = `catalyst-${project}-base:${remotePath(destination)}`;

  if (!destination.encryption) {
    return [
      ['type', 'alias'],
      ['remote', remote],
    ];
  }

  if (!secrets.encryptionPassword) {
    throw new Error('The backup destination is encrypted but no encryption password was given.');
  }

  return [
    ['type', 'crypt'],
    ['remote', remote],
    // In clear: `configure-destination` obscures it on the server.
    ['password', secrets.encryptionPassword],
    ['filename_encryption', 'off'],
    ['directory_name_encryption', 'false'],
  ];
}

function renderSection(name: string, entries: Entries): string {
  for (const [key, value] of entries) {
    // Names the key, never the value: a rejected value can be a secret.
    if (['\n', '\r', '\0'].some((character) => value.includes(character))) {
      throw new Error(`The rclone value of "${key}" cannot hold a line break or NUL.`);
    }
  }

  return [`[${name}]`, ...entries.map(([key, value]) => `${key} = ${value}`)].join('\n');
}

/**
 * The whole rclone configuration of a project: the `-base` remote with the type's own fields and
 * the remote `catalyst-<project>` the script always uses (an `alias`, or a `crypt` with
 * encryption). `pass` and `password` stay in clear, for the script to obscure on the server.
 */
export function renderRcloneConfig(input: {
  destination: BackupDestination;
  project: string;
  secrets: BackupDestinationSecrets;
}): string {
  const { destination, project, secrets } = input;

  if (!isName(project)) {
    throw new Error(`The project name "${project}" is not valid for the backup configuration.`);
  }

  return `${[
    renderSection(`catalyst-${project}-base`, baseEntries(destination, secrets, project)),
    renderSection(`catalyst-${project}`, usedRemoteEntries(destination, secrets, project)),
  ].join('\n\n')}\n`;
}
