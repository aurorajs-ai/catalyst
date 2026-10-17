import { expect } from 'chai';

import type { BackupDestination } from '../../src/deploy/domain/backup-declaration.js';
import type { CoolifyEnvironmentTarget, CoolifyServerTarget } from '../../src/deploy/domain/deployment-resolver.js';

import { type BackupInputsIo, readBackupSecrets } from '../../src/deploy/factories/adapter.factory.js';

const s3: BackupDestination = {
  bucket: 'copies',
  encryption: false,
  endpoint: 'https://s3.example.com',
  path: 'shop',
  region: 'eu-west-1',
  type: 's3',
};
const azure: BackupDestination = { account: 'acct', container: 'copies', encryption: false, path: 'shop', type: 'azure' };
const gcs: BackupDestination = { bucket: 'copies', encryption: false, path: 'shop', type: 'gcs' };
const sftp: BackupDestination = {
  encryption: false,
  host: 'backups.example.com',
  hostKey: 'backups.example.com ssh-ed25519 AAAA',
  path: '/copies',
  port: 22,
  type: 'sftp',
  user: 'shop',
};
const ftps: BackupDestination = {
  encryption: false,
  host: 'ftp.example.com',
  path: '/copies',
  port: 21,
  type: 'ftps',
  user: 'shop',
};

const SERVER: CoolifyServerTarget = {
  admin: { email: 'ops@example.com', username: 'admin' },
  automaticReboot: false,
  coolifyVersion: '4.4.6',
  dockerAddressPool: '172.30.0.0/16',
  environments: [],
  host: '203.0.113.10',
  port: 22,
  privateKeyPath: '/k',
  user: 'root',
};

function deployment(destination: BackupDestination | undefined, backups: boolean[] = [true]) {
  const environments = backups.map((declares, index) => ({
    ...(declares && { backups: { contents: 'files', retentionDays: 30, schedule: 'daily' } }),
    name: `env${index}`,
  })) as CoolifyEnvironmentTarget[];

  return {
    ...(destination && { backupDestination: destination }),
    dnsProvider: undefined,
    provider: 'coolify' as const,
    servers: [{ ...SERVER, environments }],
  };
}

/** An environment and a file system that record every name the code asks for. */
function recordingIo(
  env: Record<string, string>,
  files: Record<string, string> = {},
): { io: BackupInputsIo; reads: string[] } {
  const reads: string[] = [];
  const io: BackupInputsIo = {
    env: new Proxy(env, {
      get(target, name) {
        reads.push(String(name));
        return target[name as string];
      },
    }),
    readFile(path) {
      reads.push(path);
      if (!(path in files)) {
        throw new Error(`ENOENT: ${path}`);
      }

      return files[path];
    },
  };

  return { io, reads };
}

function errorOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('expected the action to throw');
}

const SERVICE_ACCOUNT = '{\n  "type": "service_account",\n  "private_key": "-----BEGIN-----\\nabc\\n-----END-----\\n"\n}\n';

describe('readBackupSecrets', () => {
  describe('which variables are read', () => {
    const cases: Array<[BackupDestination, Record<string, string>, string[]]> = [
      [s3, { CATALYST_BACKUP_S3_ACCESS_KEY: 'ak', CATALYST_BACKUP_S3_SECRET_KEY: 'sk' }, ['CATALYST_BACKUP_S3_ACCESS_KEY', 'CATALYST_BACKUP_S3_SECRET_KEY']],
      [azure, { CATALYST_BACKUP_AZURE_KEY: 'key' }, ['CATALYST_BACKUP_AZURE_KEY']],
      [gcs, { CATALYST_BACKUP_GCS_CREDENTIALS_FILE: '/sa.json' }, ['CATALYST_BACKUP_GCS_CREDENTIALS_FILE', '/sa.json']],
      [sftp, { CATALYST_BACKUP_SFTP_PASSWORD: 'pw' }, ['CATALYST_BACKUP_SFTP_PASSWORD', 'CATALYST_BACKUP_SFTP_KEY_FILE']],
      [ftps, { CATALYST_BACKUP_FTPS_PASSWORD: 'pw' }, ['CATALYST_BACKUP_FTPS_PASSWORD']],
    ];

    for (const [destination, env, expected] of cases) {
      it(`reads exactly the variables of ${destination.type}, and never those of another type`, () => {
        const everything = {
          CATALYST_BACKUP_AZURE_KEY: 'other',
          CATALYST_BACKUP_ENCRYPTION_PASSWORD: 'other',
          CATALYST_BACKUP_FTPS_PASSWORD: 'other',
          CATALYST_BACKUP_GCS_CREDENTIALS_FILE: '/other.json',
          CATALYST_BACKUP_S3_ACCESS_KEY: 'other',
          CATALYST_BACKUP_S3_SECRET_KEY: 'other',
          CATALYST_BACKUP_SFTP_KEY_FILE: '/other.key',
          CATALYST_BACKUP_SFTP_PASSWORD: 'other',
          ...env,
        };
        if (destination.type === 'sftp') {
          // The two sftp variables exclude each other: the case sets the one it uses.
          delete (everything as Record<string, string>).CATALYST_BACKUP_SFTP_KEY_FILE;
        }

        const { io, reads } = recordingIo(everything, { '/other.json': '{}', '/other.key': 'k', '/sa.json': SERVICE_ACCOUNT });

        readBackupSecrets(deployment(destination), io);

        expect([...reads].sort()).to.deep.equal([...expected].sort());
      });
    }

    it('reads the encryption password only with encryption true', () => {
      const encrypted = { ...ftps, encryption: true };
      const { io, reads } = recordingIo({
        CATALYST_BACKUP_ENCRYPTION_PASSWORD: 'enc',
        CATALYST_BACKUP_FTPS_PASSWORD: 'pw',
      });

      const secrets = readBackupSecrets(deployment(encrypted), io);

      expect(reads).to.include('CATALYST_BACKUP_ENCRYPTION_PASSWORD');
      expect(secrets?.encryptionPassword).to.equal('enc');
    });
  });

  describe('what is returned', () => {
    it('returns the s3 keys', () => {
      const { io } = recordingIo({ CATALYST_BACKUP_S3_ACCESS_KEY: 'ak', CATALYST_BACKUP_S3_SECRET_KEY: 'sk' });

      expect(readBackupSecrets(deployment(s3), io)).to.deep.equal({
        credentials: { accessKey: 'ak', secretKey: 'sk', type: 's3' },
      });
    });

    it('returns the azure and ftps credentials', () => {
      expect(readBackupSecrets(deployment(azure), recordingIo({ CATALYST_BACKUP_AZURE_KEY: 'k' }).io)).to.deep.equal({
        credentials: { key: 'k', type: 'azure' },
      });
      expect(readBackupSecrets(deployment(ftps), recordingIo({ CATALYST_BACKUP_FTPS_PASSWORD: 'p' }).io)).to.deep.equal({
        credentials: { password: 'p', type: 'ftps' },
      });
    });

    it('returns the content of the gcs credentials file', () => {
      const { io } = recordingIo({ CATALYST_BACKUP_GCS_CREDENTIALS_FILE: '/sa.json' }, { '/sa.json': SERVICE_ACCOUNT });

      expect(readBackupSecrets(deployment(gcs), io)?.credentials).to.deep.equal({
        serviceAccountJson: SERVICE_ACCOUNT,
        type: 'gcs',
      });
    });

    it('returns the sftp password, or the content of the key file', () => {
      const withPassword = recordingIo({ CATALYST_BACKUP_SFTP_PASSWORD: 'pw' }).io;
      const withKey = recordingIo({ CATALYST_BACKUP_SFTP_KEY_FILE: '/id' }, { '/id': 'PEM' }).io;

      expect(readBackupSecrets(deployment(sftp), withPassword)?.credentials).to.deep.equal({ password: 'pw', type: 'sftp' });
      expect(readBackupSecrets(deployment(sftp), withKey)?.credentials).to.deep.equal({ privateKey: 'PEM', type: 'sftp' });
    });
  });

  describe('what fails, before any remote action', () => {
    it('names each missing variable and the type', () => {
      const message = errorOf(() => readBackupSecrets(deployment(s3), recordingIo({}).io));

      expect(message).to.include('CATALYST_BACKUP_S3_ACCESS_KEY');
      expect(message).to.include('CATALYST_BACKUP_S3_SECRET_KEY');
      expect(message).to.include('s3');
    });

    it('treats an empty variable as missing', () => {
      const message = errorOf(() => readBackupSecrets(deployment(azure), recordingIo({ CATALYST_BACKUP_AZURE_KEY: '' }).io));

      expect(message).to.include('CATALYST_BACKUP_AZURE_KEY');
      expect(message).to.include('azure');
    });

    it('names both sftp variables when neither is set', () => {
      const message = errorOf(() => readBackupSecrets(deployment(sftp), recordingIo({}).io));

      expect(message).to.include('CATALYST_BACKUP_SFTP_PASSWORD');
      expect(message).to.include('CATALYST_BACKUP_SFTP_KEY_FILE');
    });

    it('names both sftp variables when both are set, and reads no file', () => {
      const { io, reads } = recordingIo(
        { CATALYST_BACKUP_SFTP_KEY_FILE: '/id', CATALYST_BACKUP_SFTP_PASSWORD: 'pw' },
        { '/id': 'PEM' },
      );

      const message = errorOf(() => readBackupSecrets(deployment(sftp), io));

      expect(message).to.include('CATALYST_BACKUP_SFTP_PASSWORD');
      expect(message).to.include('CATALYST_BACKUP_SFTP_KEY_FILE');
      expect(message).to.include('sftp');
      expect(reads).to.not.include('/id');
    });

    it('fails on an unreadable sftp key file, naming the variable and the path but not its content', () => {
      const { io } = recordingIo({ CATALYST_BACKUP_SFTP_KEY_FILE: '/missing' });

      const message = errorOf(() => readBackupSecrets(deployment(sftp), io));

      expect(message).to.include('CATALYST_BACKUP_SFTP_KEY_FILE');
      expect(message).to.include('/missing');
    });

    it('fails on an unreadable gcs credentials file', () => {
      const { io } = recordingIo({ CATALYST_BACKUP_GCS_CREDENTIALS_FILE: '/missing.json' });

      expect(errorOf(() => readBackupSecrets(deployment(gcs), io))).to.include('CATALYST_BACKUP_GCS_CREDENTIALS_FILE');
    });

    it('fails when the gcs file is not JSON, without echoing its content', () => {
      const { io } = recordingIo({ CATALYST_BACKUP_GCS_CREDENTIALS_FILE: '/sa.json' }, { '/sa.json': 'not-json-SECRETISH' });

      const message = errorOf(() => readBackupSecrets(deployment(gcs), io));

      expect(message).to.include('CATALYST_BACKUP_GCS_CREDENTIALS_FILE');
      expect(message).to.include('JSON');
      expect(message).to.not.include('SECRETISH');
    });

    it('fails when the gcs file is JSON but not an object', () => {
      const { io } = recordingIo({ CATALYST_BACKUP_GCS_CREDENTIALS_FILE: '/sa.json' }, { '/sa.json': '[1]' });

      expect(errorOf(() => readBackupSecrets(deployment(gcs), io))).to.include('JSON object');
    });

    it('requires the encryption password with encryption true, naming it', () => {
      const encrypted = { ...ftps, encryption: true };
      const { io } = recordingIo({ CATALYST_BACKUP_FTPS_PASSWORD: 'pw' });

      expect(errorOf(() => readBackupSecrets(deployment(encrypted), io))).to.include('CATALYST_BACKUP_ENCRYPTION_PASSWORD');
    });

    it('reports every missing variable in one error', () => {
      const encrypted = { ...ftps, encryption: true };

      const message = errorOf(() => readBackupSecrets(deployment(encrypted), recordingIo({}).io));

      expect(message).to.include('CATALYST_BACKUP_FTPS_PASSWORD');
      expect(message).to.include('CATALYST_BACKUP_ENCRYPTION_PASSWORD');
    });
  });

  describe('when no environment declares backups', () => {
    it('reads nothing and returns nothing', () => {
      const { io, reads } = recordingIo({ CATALYST_BACKUP_FTPS_PASSWORD: 'pw' });

      expect(readBackupSecrets(deployment(ftps, [false, false]), io)).to.equal(undefined);
      expect(readBackupSecrets(deployment(undefined, [false]), io)).to.equal(undefined);
      expect(reads).to.deep.equal([]);
    });

    it('reads once when at least one of several environments declares them', () => {
      const { io, reads } = recordingIo({ CATALYST_BACKUP_FTPS_PASSWORD: 'pw' });

      expect(readBackupSecrets(deployment(ftps, [false, true, true]), io)).to.not.equal(undefined);
      expect(reads).to.deep.equal(['CATALYST_BACKUP_FTPS_PASSWORD']);
    });
  });
});
