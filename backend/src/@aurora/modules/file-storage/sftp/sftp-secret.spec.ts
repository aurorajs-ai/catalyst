import { FILE_STORAGE_ERROR_CODE, FileStorageError } from '../file-storage.error.js';
import { parseSftpSecret } from './sftp-secret.js';

const FINGERPRINT = `SHA256:${'A'.repeat(43)}`;

const validSecret = (overrides: Record<string, unknown> = {}): string =>
  JSON.stringify({
    host: 'sftp.example.com',
    port: 2222,
    basePath: '/archive',
    hostKeyFingerprint: FINGERPRINT,
    credential: { type: 'PASSWORD', username: 'archiver', password: 'p4ss-w0rd' },
    ...overrides,
  });

const failureOf = (secret: string): FileStorageError => {
  try {
    parseSftpSecret(secret);
  } catch (error) {
    expect(error).toBeInstanceOf(FileStorageError);
    return error as FileStorageError;
  }
  throw new Error('parseSftpSecret did not throw');
};

describe('parseSftpSecret', () => {
  it('returns the connection settings of a valid secret', () => {
    expect(parseSftpSecret(validSecret())).toEqual({
      host: 'sftp.example.com',
      port: 2222,
      basePath: '/archive',
      hostKeyFingerprint: FINGERPRINT,
      username: 'archiver',
      password: 'p4ss-w0rd',
      timeoutSeconds: 20,
    });
  });

  it('defaults timeoutSeconds to 20 and keeps a configured value', () => {
    expect(parseSftpSecret(validSecret()).timeoutSeconds).toBe(20);
    expect(parseSftpSecret(validSecret({ timeoutSeconds: 45 })).timeoutSeconds).toBe(45);
    expect(parseSftpSecret(validSecret({ timeoutSeconds: 3600 })).timeoutSeconds).toBe(3600);
  });

  it.each([0, 3601, 1.5, -5, '30', null])(
    'rejects timeoutSeconds %j naming the field',
    (timeoutSeconds) => {
      const failure = failureOf(validSecret({ timeoutSeconds }));

      expect(failure.code).toBe(FILE_STORAGE_ERROR_CODE.INVALID_SECRET);
      expect(failure.message).toContain('"timeoutSeconds"');
    },
  );

  it('never puts the rejected timeoutSeconds value in the error', () => {
    const failure = failureOf(validSecret({ timeoutSeconds: 'leaky-7431' }));

    expect(failure.message).not.toContain('leaky-7431');
  });

  it('defaults the port to 22', () => {
    const { port, ...withoutPort } = JSON.parse(validSecret());
    expect(port).toBe(2222);

    expect(parseSftpSecret(JSON.stringify(withoutPort)).port).toBe(22);
  });

  it.each([0, 65536, 70000, 22.5, '22', -1])('rejects the port %j naming "port"', (port) => {
    const failure = failureOf(validSecret({ port }));

    expect(failure.code).toBe(FILE_STORAGE_ERROR_CODE.INVALID_SECRET);
    expect(failure.message).toContain('"port"');
  });

  it.each([1, 22, 65535])('accepts the port %i', (port) => {
    expect(parseSftpSecret(validSecret({ port })).port).toBe(port);
  });

  it.each([
    ['an empty base path', '', ''],
    ['a blank base path', '   ', ''],
    ['an absolute base path', '/data/archive', '/data/archive'],
    ['repeated slashes', '/data//archive', '/data/archive'],
    ['dot levels', '/data/./archive/../archive', '/data/archive/archive'],
    ['a relative base path', 'archive/2026', 'archive/2026'],
    ['the root', '/', '/'],
  ])('normalizes %s', (_name, basePath, expected) => {
    expect(parseSftpSecret(validSecret({ basePath })).basePath).toBe(expected);
  });

  it('treats a missing base path as the home folder', () => {
    const { basePath, ...withoutBase } = JSON.parse(validSecret());
    expect(basePath).toBe('/archive');

    expect(parseSftpSecret(JSON.stringify(withoutBase)).basePath).toBe('');
  });

  it('rejects a base path that is not text, naming "basePath"', () => {
    expect(failureOf(validSecret({ basePath: 5 })).message).toContain('"basePath"');
  });

  it('rejects a missing host fingerprint naming "hostKeyFingerprint"', () => {
    const { hostKeyFingerprint, ...without } = JSON.parse(validSecret());
    expect(hostKeyFingerprint).toBe(FINGERPRINT);

    expect(failureOf(JSON.stringify(without)).message).toContain('"hostKeyFingerprint"');
  });

  it.each([
    'SHA256:short',
    `SHA256:${'A'.repeat(44)}`,
    `sha256:${'A'.repeat(43)}`,
    `MD5:${'A'.repeat(43)}`,
    `SHA256:${'A'.repeat(42)}=`,
    'SHA256:<fingerprint>',
  ])('rejects the fingerprint %s', (hostKeyFingerprint) => {
    expect(failureOf(validSecret({ hostKeyFingerprint })).message).toContain(
      '"hostKeyFingerprint"',
    );
  });

  it.each([
    ['a missing host', { host: undefined }, '"host"'],
    ['an empty host', { host: '' }, '"host"'],
    ['a host with a space', { host: 'bad host' }, '"host"'],
    ['a missing credential block', { credential: undefined }, '"credential"'],
    ['a non-object credential', { credential: 'x' }, '"credential"'],
    [
      'an unsupported credential type',
      { credential: { type: 'PRIVATE_KEY', username: 'u', password: 'p' } },
      '"credential.type"',
    ],
    [
      'a missing credential type',
      { credential: { username: 'u', password: 'p' } },
      '"credential.type"',
    ],
    [
      'an empty username',
      { credential: { type: 'PASSWORD', username: '', password: 'p' } },
      '"credential.username"',
    ],
    [
      'an empty password',
      { credential: { type: 'PASSWORD', username: 'u', password: '' } },
      '"credential.password"',
    ],
  ])('rejects %s naming the field', (_name, overrides, field) => {
    const failure = failureOf(validSecret(overrides));

    expect(failure.code).toBe(FILE_STORAGE_ERROR_CODE.INVALID_SECRET);
    expect(failure.message).toContain(field);
  });

  it('rejects text that is not JSON without quoting it', () => {
    const failure = failureOf('{"password": "leaky-value"');

    expect(failure.code).toBe(FILE_STORAGE_ERROR_CODE.INVALID_SECRET);
    expect(failure.message).not.toContain('leaky-value');
  });

  it('rejects JSON that is not an object', () => {
    expect(failureOf('[1]').code).toBe(FILE_STORAGE_ERROR_CODE.INVALID_SECRET);
  });

  it('never puts a value of the secret in an error message', () => {
    const secrets = [
      validSecret({ port: 70000 }),
      validSecret({ hostKeyFingerprint: 'SHA256:leaky-fingerprint' }),
      validSecret({
        credential: { type: 'PRIVATE_KEY', username: 'leaky-user', password: 'leaky-pass' },
      }),
      validSecret({ host: 'leaky host' }),
      validSecret({ basePath: 7 }),
    ];

    for (const secret of secrets) {
      const { message } = failureOf(secret);

      for (const leaked of ['70000', 'leaky', 'PRIVATE_KEY', 'p4ss-w0rd', 'archiver']) {
        expect(message).not.toContain(leaked);
      }
    }
  });
});
