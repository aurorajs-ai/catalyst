import { expect } from 'chai';

import type { BackupDestination } from '../../src/deploy/domain/backup-declaration.js';
import type { BackupDestinationSecrets } from '../../src/deploy/domain/backup-secrets.js';

import { renderRcloneConfig } from '../../src/deploy/domain/backup-rclone-config.js';

const s3: BackupDestination = {
  bucket: 'copies',
  encryption: false,
  endpoint: 'https://s3.example.com',
  path: 'shop',
  region: 'eu-west-1',
  type: 's3',
};
const azure: BackupDestination = { account: 'acct', container: 'blobs', encryption: false, path: 'shop', type: 'azure' };
const gcs: BackupDestination = { bucket: 'copies', encryption: false, path: 'shop', type: 'gcs' };
const sftp: BackupDestination = {
  encryption: false,
  host: 'backups.example.com',
  hostKey: '[backups.example.com]:2222 ecdsa-sha2-nistp256 AAAAE2VjZHNh',
  path: '/copies',
  port: 2222,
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

const SERVICE_ACCOUNT = { 'client_email': 'sa@example.iam', 'private_key': '-----BEGIN-----\nabc\n-----END-----\n', 'type': 'service_account' };
const PEM = '-----BEGIN OPENSSH PRIVATE KEY-----\nb3Blbn\nssh\n-----END OPENSSH PRIVATE KEY-----\n';

const credentials: Record<string, BackupDestinationSecrets> = {
  azure: { credentials: { key: 'azure-key', type: 'azure' } },
  ftps: { credentials: { password: 'ftps-pw', type: 'ftps' } },
  gcs: { credentials: { serviceAccountJson: JSON.stringify(SERVICE_ACCOUNT, undefined, 2), type: 'gcs' } },
  s3: { credentials: { accessKey: 'AK', secretKey: 'SK', type: 's3' } },
  sftp: { credentials: { password: 'sftp-pw', type: 'sftp' } },
  sftpKey: { credentials: { privateKey: PEM, type: 'sftp' } },
};

type Sections = Record<string, Record<string, string>>;

/** A reader as strict as the file's shape promises: sections, `key = value` lines and blank lines only. */
function parseIni(text: string): Sections {
  const sections: Sections = {};
  let current: Record<string, string> | undefined;

  for (const line of text.split('\n')) {
    const section = /^\[([^\]]+)]$/.exec(line);
    const entry = /^([\w]+) = (.+)$/.exec(line);

    if (section) {
      current = {};
      sections[section[1]] = current;
    } else if (entry && current) {
      current[entry[1]] = entry[2];
    } else if (line !== '') {
      throw new Error(`Unexpected line: ${line}`);
    }
  }

  return sections;
}

function render(destination: BackupDestination, secrets: BackupDestinationSecrets, project = 'shop'): Sections {
  return parseIni(renderRcloneConfig({ destination, project, secrets }));
}

function errorOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('expected the action to throw');
}

describe('renderRcloneConfig', () => {
  describe('the base remote of each type', () => {
    it('renders s3 with the bucket-limited credential flag and nothing else', () => {
      expect(render(s3, credentials.s3)['catalyst-shop-base']).to.deep.equal({
        'access_key_id': 'AK',
        endpoint: 'https://s3.example.com',
        'no_check_bucket': 'true',
        provider: 'Other',
        region: 'eu-west-1',
        'secret_access_key': 'SK',
        type: 's3',
      });
    });

    it('renders azure', () => {
      expect(render(azure, credentials.azure)['catalyst-shop-base']).to.deep.equal({
        account: 'acct',
        key: 'azure-key',
        type: 'azureblob',
      });
    });

    it('renders gcs with the service-account JSON on one line and uniform bucket-level access', () => {
      const base = render(gcs, credentials.gcs)['catalyst-shop-base'];

      expect(Object.keys(base).sort()).to.deep.equal(['bucket_policy_only', 'service_account_credentials', 'type']);
      expect(base.type).to.equal('google cloud storage');
      expect(base.bucket_policy_only).to.equal('true');
      expect(JSON.parse(base.service_account_credentials)).to.deep.equal(SERVICE_ACCOUNT);
    });

    it('renders sftp with a password, the pinned known_hosts file and the algorithm of the declared key', () => {
      expect(render(sftp, credentials.sftp)['catalyst-shop-base']).to.deep.equal({
        host: 'backups.example.com',
        'host_key_algorithms': 'ecdsa-sha2-nistp256',
        'known_hosts_file': '/etc/catalyst/backup/shop.known_hosts',
        pass: 'sftp-pw',
        port: '2222',
        type: 'sftp',
        user: 'shop',
      });
    });

    it('takes the host key algorithm from the declared line, whatever its type', () => {
      const ed25519 = { ...sftp, hostKey: '[backups.example.com]:2222 ssh-ed25519 AAAAC3Nz' } as BackupDestination;

      expect(render(ed25519, credentials.sftp)['catalyst-shop-base'].host_key_algorithms).to.equal('ssh-ed25519');
    });

    it('offers the SHA-2 signature algorithms, space separated, for an ssh-rsa host key', () => {
      const rsa = { ...sftp, hostKey: '[backups.example.com]:2222 ssh-rsa AAAAB3NzaC1yc2E' } as BackupDestination;

      expect(render(rsa, credentials.sftp)['catalyst-shop-base'].host_key_algorithms).to.equal('rsa-sha2-512 rsa-sha2-256');
    });

    it('renders an sftp private key as key_pem on one line, newlines written as backslash-n, and no pass', () => {
      const base = render(sftp, credentials.sftpKey)['catalyst-shop-base'];

      expect(base.key_pem).to.equal(String.raw`-----BEGIN OPENSSH PRIVATE KEY-----\nb3Blbn\nssh\n-----END OPENSSH PRIVATE KEY-----`);
      expect(base).to.not.have.property('pass');
    });

    it('writes a CRLF private key the same way', () => {
      const secrets = { credentials: { privateKey: PEM.replaceAll('\n', '\r\n'), type: 'sftp' } } as BackupDestinationSecrets;

      expect(render(sftp, secrets)['catalyst-shop-base'].key_pem).to.not.include('\r');
    });

    it('renders ftps with explicit TLS', () => {
      expect(render(ftps, credentials.ftps)['catalyst-shop-base']).to.deep.equal({
        'explicit_tls': 'true',
        host: 'ftp.example.com',
        pass: 'ftps-pw',
        port: '21',
        type: 'ftp',
        user: 'shop',
      });
    });
  });

  describe('the remote the script uses', () => {
    const remotes: Array<[BackupDestination, BackupDestinationSecrets, string]> = [
      [s3, credentials.s3, 'catalyst-shop-base:copies/shop'],
      [azure, credentials.azure, 'catalyst-shop-base:blobs/shop'],
      [gcs, credentials.gcs, 'catalyst-shop-base:copies/shop'],
      [sftp, credentials.sftp, 'catalyst-shop-base:/copies'],
      [ftps, credentials.ftps, 'catalyst-shop-base:/copies'],
    ];

    for (const [destination, secrets, remote] of remotes) {
      it(`is an alias of ${remote} without encryption (${destination.type})`, () => {
        expect(render(destination, secrets)['catalyst-shop']).to.deep.equal({ remote, type: 'alias' });
      });
    }

    it('joins a bucket and a path declared with a leading slash with a single slash', () => {
      expect(render({ ...s3, path: '/shop' }, credentials.s3)['catalyst-shop'].remote).to.equal('catalyst-shop-base:copies/shop');
    });

    it('is a crypt remote with encryption, keeping file and folder names readable', () => {
      const secrets = { ...credentials.s3, encryptionPassword: 'enc-pw' };

      expect(render({ ...s3, encryption: true }, secrets)['catalyst-shop']).to.deep.equal({
        'directory_name_encryption': 'false',
        'filename_encryption': 'off',
        password: 'enc-pw',
        remote: 'catalyst-shop-base:copies/shop',
        type: 'crypt',
      });
    });

    it('names both remotes after the project', () => {
      expect(Object.keys(render(ftps, credentials.ftps, 'my-app'))).to.deep.equal(['catalyst-my-app-base', 'catalyst-my-app']);
    });
  });

  describe('what it refuses', () => {
    it('writes every value on one line', () => {
      const text = renderRcloneConfig({ destination: sftp, project: 'shop', secrets: credentials.sftpKey });

      for (const line of text.split('\n')) {
        expect(line).to.match(/^(|\[[\w-]+]|\w+ = [^\n]+)$/);
      }
    });

    it('rejects a declared value with a line break, naming the key and not the value', () => {
      const message = errorOf(() => render({ ...ftps, host: 'ftp.example.com\nuser = root' }, credentials.ftps));

      expect(message).to.include('host');
      expect(message).to.not.include('root');
    });

    it('renders a secret with a closing bracket: only a line break can break a key = value line', () => {
      const secrets = { credentials: { password: 'pw]x[y', type: 'ftps' } } as BackupDestinationSecrets;

      expect(render(ftps, secrets)['catalyst-shop-base'].pass).to.equal('pw]x[y');
    });

    it('rejects a secret with a line break, a carriage return or NUL, without echoing it', () => {
      for (const bad of ['pw\nSECRETISH', 'pw\rSECRETISH', 'pw\u0000SECRETISH']) {
        const secrets = { credentials: { password: bad, type: 'ftps' } } as BackupDestinationSecrets;
        const message = errorOf(() => render(ftps, secrets));

        expect(message).to.include('pass');
        expect(message).to.not.include('SECRETISH');
      }
    });

    it('rejects an encrypted destination without the encryption password', () => {
      expect(errorOf(() => render({ ...s3, encryption: true }, credentials.s3))).to.include('encryption password');
    });

    it('rejects credentials of another type than the destination', () => {
      expect(errorOf(() => render(s3, credentials.azure))).to.include('s3');
    });

    it('rejects a project name that is not a name', () => {
      expect(errorOf(() => render(s3, credentials.s3, 'Not A Name'))).to.include('project');
    });
  });
});
