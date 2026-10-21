import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Crypt } from '@aurorajs.dev/core-back';
import {
  IAG7_SFTP_CONFIG_STATUS,
  iag7ResolveSftpConfig,
} from './iag7-resolve-sftp-config.function.js';

describe('iag7ResolveSftpConfig', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-iag7-sftp-keys-'));
    const { publicKey, privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    writeFileSync(join(tmpKeysDir, 'oauth-public.key'), publicKey);
    writeFileSync(join(tmpKeysDir, 'oauth-private.key'), privateKey);

    process.env.OAUTH_PUBLIC_KEY_PATH = join(tmpKeysDir, 'oauth-public.key');
    process.env.OAUTH_PRIVATE_KEY_PATH = join(tmpKeysDir, 'oauth-private.key');
  });

  afterAll(() => {
    if (previousPublicKeyPath === undefined) delete process.env.OAUTH_PUBLIC_KEY_PATH;
    else process.env.OAUTH_PUBLIC_KEY_PATH = previousPublicKeyPath;

    if (previousPrivateKeyPath === undefined) delete process.env.OAUTH_PRIVATE_KEY_PATH;
    else process.env.OAUTH_PRIVATE_KEY_PATH = previousPrivateKeyPath;

    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  const PLAINTEXT_PASSWORD = 'sftp-secret-plaintext';
  const FINGERPRINT = 'SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2s';
  const values = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
    sftpHost: 'sftp.iag7.example',
    sftpPort: 2222,
    sftpBasePath: '/archive',
    sftpUser: 'archiver',
    sftpPassword: Crypt.encryptWithAuroraPublicKey(PLAINTEXT_PASSWORD),
    sftpHostKeyFingerprint: FINGERPRINT,
    ...overrides,
  });

  it('is READY with the decrypted password and the stored settings', () => {
    expect(iag7ResolveSftpConfig(values())).toEqual({
      status: IAG7_SFTP_CONFIG_STATUS.READY,
      config: {
        host: 'sftp.iag7.example',
        port: 2222,
        basePath: '/archive',
        username: 'archiver',
        password: PLAINTEXT_PASSWORD,
        hostKeyFingerprint: FINGERPRINT,
      },
    });
  });

  it('trims the whitespace around the fingerprint', () => {
    expect(
      iag7ResolveSftpConfig(values({ sftpHostKeyFingerprint: `  ${FINGERPRINT}\n` })),
    ).toMatchObject({
      status: IAG7_SFTP_CONFIG_STATUS.READY,
      config: { hostKeyFingerprint: FINGERPRINT },
    });
  });

  it.each([
    ['missing', undefined],
    ['blank', '   '],
    ['an MD5 fingerprint', 'MD5:16:27:ac:a5:76:28:2d:36:63:1b:56:4d:eb:df:a6:48'],
    ['a SHA256 fingerprint without the prefix', 'uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2s'],
    ['a SHA256 fingerprint with padding', 'SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2s='],
    ['a SHA256 fingerprint that is too short', 'SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2'],
    [
      'a SHA256 fingerprint with a foreign character',
      'SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2!',
    ],
    ['not a string', 42],
  ])(
    'is INCOMPLETE when the fingerprint is %s: the archive must verify the server',
    (_name, value) => {
      expect(iag7ResolveSftpConfig(values({ sftpHostKeyFingerprint: value }))).toEqual({
        status: IAG7_SFTP_CONFIG_STATUS.INCOMPLETE,
      });
    },
  );

  it('defaults the port to 22 and the base path to the home of the user', () => {
    const result = iag7ResolveSftpConfig(values({ sftpPort: undefined, sftpBasePath: undefined }));

    expect(result).toMatchObject({
      status: IAG7_SFTP_CONFIG_STATUS.READY,
      config: { port: 22, basePath: '' },
    });
  });

  it.each(['sftpHost', 'sftpUser', 'sftpPassword'])('is INCOMPLETE when %s is missing', (key) => {
    expect(iag7ResolveSftpConfig(values({ [key]: undefined }))).toEqual({
      status: IAG7_SFTP_CONFIG_STATUS.INCOMPLETE,
    });
  });

  it.each(['sftpHost', 'sftpUser'])('is INCOMPLETE when %s is blank', (key) => {
    expect(iag7ResolveSftpConfig(values({ [key]: '   ' }))).toEqual({
      status: IAG7_SFTP_CONFIG_STATUS.INCOMPLETE,
    });
  });

  it('is INCOMPLETE when there are no values at all', () => {
    expect(iag7ResolveSftpConfig({})).toEqual({ status: IAG7_SFTP_CONFIG_STATUS.INCOMPLETE });
  });

  it.each([0, -1, 65536, 22.5, '22', Number.NaN])(
    'is INCOMPLETE when the port is %j: it is not a TCP port',
    (sftpPort) => {
      expect(iag7ResolveSftpConfig(values({ sftpPort }))).toEqual({
        status: IAG7_SFTP_CONFIG_STATUS.INCOMPLETE,
      });
    },
  );

  it('is UNDECRYPTABLE when the stored password is not a ciphertext of this server', () => {
    expect(iag7ResolveSftpConfig(values({ sftpPassword: 'not-a-ciphertext' }))).toEqual({
      status: IAG7_SFTP_CONFIG_STATUS.UNDECRYPTABLE,
    });
  });

  it('is UNDECRYPTABLE when the decryption yields no value', () => {
    const decrypt = vi.spyOn(Crypt, 'decryptWithAuroraPrivateKey').mockReturnValue(null as never);

    try {
      expect(iag7ResolveSftpConfig(values())).toEqual({
        status: IAG7_SFTP_CONFIG_STATUS.UNDECRYPTABLE,
      });
    } finally {
      decrypt.mockRestore();
    }
  });

  it('never carries the password in a non-READY answer', () => {
    const answer = JSON.stringify(iag7ResolveSftpConfig(values({ sftpHost: undefined })));

    expect(answer).not.toContain(PLAINTEXT_PASSWORD);
  });
});
