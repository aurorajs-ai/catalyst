import { createHash } from 'node:crypto';

import { Iag7SftpClientError } from './iag7-sftp-client.error.js';
import { Iag7SftpClient } from './iag7-sftp.client.js';

const sftp = vi.hoisted(() => ({
  connect: vi.fn(),
  mkdir: vi.fn(),
  put: vi.fn(),
  exists: vi.fn(),
  delete: vi.fn(),
  end: vi.fn(),
}));

vi.mock('ssh2-sftp-client', () => ({
  default: vi.fn(function () {
    return sftp;
  }),
}));

const fingerprintOf = (key: Buffer): string =>
  `SHA256:${createHash('sha256').update(key).digest('base64').replace(/=+$/, '')}`;
const HOST_KEY = Buffer.from('presented-host-key');
const config = {
  host: 'sftp.iag7.example',
  port: 2222,
  basePath: '/archive',
  username: 'archiver',
  password: 'sftp-secret-plaintext',
  hostKeyFingerprint: fingerprintOf(HOST_KEY),
};
const content = Buffer.from('%PDF-1.7');

describe('Iag7SftpClient', () => {
  const client = new Iag7SftpClient();
  let calls: string[];

  beforeEach(() => {
    vi.clearAllMocks();
    calls = [];
    sftp.connect.mockImplementation(async () => {
      calls.push('connect');
    });
    sftp.mkdir.mockImplementation(async () => {
      calls.push('mkdir');
    });
    sftp.put.mockImplementation(async () => {
      calls.push('put');
    });
    sftp.exists.mockResolvedValue('d');
    sftp.delete.mockImplementation(async () => {
      calls.push('delete');
    });
    sftp.end.mockImplementation(async () => {
      calls.push('end');
    });
  });

  const failureOf = async (action: () => Promise<unknown>): Promise<Iag7SftpClientError> => {
    const thrown = await action().catch((error: unknown) => error);
    expect(thrown).toBeInstanceOf(Iag7SftpClientError);
    return thrown as Iag7SftpClientError;
  };

  describe('upload', () => {
    const remotePath = '/archive/2026/10/S-100/1000/F-1_inv-1.pdf';

    it('connects with the stored settings and a connection timeout', async () => {
      await client.upload(config, remotePath, content);

      expect(sftp.connect).toHaveBeenCalledWith({
        host: 'sftp.iag7.example',
        port: 2222,
        username: 'archiver',
        password: 'sftp-secret-plaintext',
        readyTimeout: 20_000,
        keepaliveInterval: 10_000,
        keepaliveCountMax: 3,
        hostVerifier: expect.any(Function),
      });
    });

    it('creates the folder recursively, puts the bytes in the file and closes, in that order', async () => {
      await client.upload(config, remotePath, content);

      expect(sftp.mkdir).toHaveBeenCalledWith('/archive/2026/10/S-100/1000', true);
      expect(sftp.put).toHaveBeenCalledWith(content, remotePath);
      expect(calls).toEqual(['connect', 'mkdir', 'put', 'end']);
    });

    it('creates the folder of a relative path and skips it for a file in the root', async () => {
      await client.upload(config, '2026/10/S-100/1000/f.pdf', content);
      expect(sftp.mkdir).toHaveBeenLastCalledWith('2026/10/S-100/1000', true);

      sftp.mkdir.mockClear();
      await client.upload(config, 'f.pdf', content);
      expect(sftp.mkdir).not.toHaveBeenCalled();

      await client.upload(config, '/f.pdf', content);
      expect(sftp.mkdir).toHaveBeenLastCalledWith('/', true);
    });

    it('closes the connection when the upload fails', async () => {
      sftp.put.mockRejectedValue(new Error('put: disk full'));

      await failureOf(() => client.upload(config, remotePath, content));

      expect(sftp.end).toHaveBeenCalledTimes(1);
    });

    it('closes the connection when the folder cannot be created', async () => {
      sftp.mkdir.mockRejectedValue(new Error('mkdir: permission denied'));

      await failureOf(() => client.upload(config, remotePath, content));

      expect(sftp.end).toHaveBeenCalledTimes(1);
    });

    it('does not turn a failure to close into a failed upload', async () => {
      sftp.end.mockRejectedValue(new Error('end: socket already closed'));

      await expect(client.upload(config, remotePath, content)).resolves.toBeUndefined();
    });

    it('writes nothing, and still releases the client, when the connection fails', async () => {
      sftp.connect.mockRejectedValue(new Error('getConnection: connect ECONNREFUSED'));

      await failureOf(() => client.upload(config, remotePath, content));

      expect(sftp.mkdir).not.toHaveBeenCalled();
      expect(sftp.put).not.toHaveBeenCalled();
      expect(sftp.end).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['an authentication failure', 'getConnection: All configured authentication methods failed'],
      ['a refused login', 'getConnection: Authentication failure'],
    ])('maps %s to INVALID_CREDENTIALS', async (_name, message) => {
      sftp.connect.mockRejectedValue(new Error(message));

      const failure = await failureOf(() => client.upload(config, remotePath, content));

      expect(failure.kind).toBe('INVALID_CREDENTIALS');
      expect(failure.isRetryable).toBe(false);
    });

    it.each([
      ['a refused connection', 'getConnection: connect ECONNREFUSED 10.0.0.1:2222'],
      ['a handshake timeout', 'getConnection: Timed out while waiting for handshake'],
      ['an unknown host', 'getConnection: getaddrinfo ENOTFOUND sftp.iag7.example'],
    ])('maps %s to CONNECTION_FAILED, which a retry can fix', async (_name, message) => {
      sftp.connect.mockRejectedValue(new Error(message));

      const failure = await failureOf(() => client.upload(config, remotePath, content));

      expect(failure.kind).toBe('CONNECTION_FAILED');
      expect(failure.isRetryable).toBe(true);
    });

    it('maps a failure after the connection to UPLOAD_FAILED, which a retry can fix', async () => {
      sftp.put.mockRejectedValue(new Error('put: Permission denied'));

      const failure = await failureOf(() => client.upload(config, remotePath, content));

      expect(failure.kind).toBe('UPLOAD_FAILED');
      expect(failure.isRetryable).toBe(true);
    });

    it('never puts the password, the user or the host in the message of a failure', async () => {
      sftp.connect.mockRejectedValue(
        new Error(
          `getConnection: login archiver:sftp-secret-plaintext@sftp.iag7.example refused (Authentication failure)`,
        ),
      );
      const authFailure = await failureOf(() => client.upload(config, remotePath, content));

      sftp.connect.mockResolvedValue(undefined);
      sftp.put.mockRejectedValue(
        new Error('put: cannot write sftp-secret-plaintext for archiver at sftp.iag7.example'),
      );
      const uploadFailure = await failureOf(() => client.upload(config, remotePath, content));

      for (const failure of [authFailure, uploadFailure]) {
        expect(failure.message).not.toContain('sftp-secret-plaintext');
        expect(failure.message).not.toContain('archiver');
        expect(failure.message).not.toContain('sftp.iag7.example');
      }
    });
  });

  describe('host key verification', () => {
    const connectOptions = () =>
      sftp.connect.mock.calls[0]![0] as { hostVerifier: (key: Buffer) => boolean };

    it('always passes a host verifier to ssh2 (without hostHash, so it receives the raw key)', async () => {
      await client.upload(config, '/a/f.pdf', content);
      await client.testConnection(config);

      for (const [options] of sftp.connect.mock.calls) {
        expect(options.hostVerifier).toBeTypeOf('function');
        expect(options).not.toHaveProperty('hostHash');
      }
    });

    it('accepts the key whose SHA-256 matches the configured fingerprint', async () => {
      await client.upload(config, '/a/f.pdf', content);

      expect(connectOptions().hostVerifier(HOST_KEY)).toBe(true);
    });

    it('rejects any other key', async () => {
      await client.upload(config, '/a/f.pdf', content);

      expect(connectOptions().hostVerifier(Buffer.from('another-host-key'))).toBe(false);
    });

    it('rejects a key against a configured fingerprint of another length, without throwing', async () => {
      await client.upload({ ...config, hostKeyFingerprint: 'SHA256:short' }, '/a/f.pdf', content);

      expect(connectOptions().hostVerifier(HOST_KEY)).toBe(false);
    });

    it.each([
      ['upload', () => client.upload(config, '/a/f.pdf', content)],
      ['testConnection', () => client.testConnection(config)],
    ])(
      '%s maps a rejected host key to HOST_KEY_MISMATCH, whatever message ssh2 gives',
      async (_name, action) => {
        sftp.connect.mockImplementation(
          async (options: { hostVerifier: (key: Buffer) => boolean }) => {
            options.hostVerifier(Buffer.from('another-host-key'));
            throw new Error('getConnection: Handshake failed: no matching host key format');
          },
        );

        const failure = await failureOf(action);

        expect(failure.kind).toBe('HOST_KEY_MISMATCH');
        expect(failure.isRetryable).toBe(false);
        expect(sftp.mkdir).not.toHaveBeenCalled();
        expect(sftp.put).not.toHaveBeenCalled();
      },
    );

    it('does not mistake a network failure after an accepted key for a host key problem', async () => {
      sftp.connect.mockImplementation(
        async (options: { hostVerifier: (key: Buffer) => boolean }) => {
          options.hostVerifier(HOST_KEY);
          throw new Error('getConnection: read ECONNRESET');
        },
      );

      const failure = await failureOf(() => client.upload(config, '/a/f.pdf', content));

      expect(failure.kind).toBe('CONNECTION_FAILED');
    });
  });

  describe('testConnection', () => {
    const PROBE = /^\/archive\/\.aurora-archive-probe-[0-9a-f]+$/;

    it('connects, creates the base folder, stores a probe file, deletes it and closes, in that order', async () => {
      await client.testConnection(config);

      expect(sftp.mkdir).toHaveBeenCalledWith('/archive', true);
      expect(sftp.put).toHaveBeenCalledTimes(1);
      expect(sftp.put.mock.calls[0]![1]).toMatch(PROBE);
      expect(sftp.delete).toHaveBeenCalledWith(sftp.put.mock.calls[0]![1]);
      expect(calls).toEqual(['connect', 'mkdir', 'put', 'delete', 'end']);
    });

    it('uses the same normalized base path as the upload', async () => {
      await client.testConnection({ ...config, basePath: ' /data//archive/../archive/ ' });

      expect(sftp.mkdir).toHaveBeenCalledWith('/data/archive/archive', true);
      expect(sftp.put.mock.calls[0]![1]).toMatch(
        /^\/data\/archive\/archive\/\.aurora-archive-probe-/,
      );
    });

    it('probes relative to the home of the user when no base path is configured', async () => {
      await client.testConnection({ ...config, basePath: '' });

      expect(sftp.mkdir).not.toHaveBeenCalled();
      expect(sftp.put.mock.calls[0]![1]).toMatch(/^\.aurora-archive-probe-[0-9a-f]+$/);
    });

    it('probes the root folder of an absolute root base path', async () => {
      await client.testConnection({ ...config, basePath: '/' });

      expect(sftp.put.mock.calls[0]![1]).toMatch(/^\/\.aurora-archive-probe-/);
    });

    it('writes a different probe name on every test', async () => {
      await client.testConnection(config);
      await client.testConnection(config);

      expect(sftp.put.mock.calls[0]![1]).not.toBe(sftp.put.mock.calls[1]![1]);
    });

    it('fails with UPLOAD_FAILED, and closes, when the base folder cannot be created', async () => {
      sftp.mkdir.mockRejectedValue(new Error('mkdir: permission denied'));

      const failure = await failureOf(() => client.testConnection(config));

      expect(failure.kind).toBe('UPLOAD_FAILED');
      expect(sftp.put).not.toHaveBeenCalled();
      expect(sftp.end).toHaveBeenCalledTimes(1);
    });

    it('fails with UPLOAD_FAILED when the probe file cannot be written', async () => {
      sftp.put.mockRejectedValue(new Error('put: permission denied'));

      const failure = await failureOf(() => client.testConnection(config));

      expect(failure.kind).toBe('UPLOAD_FAILED');
      expect(sftp.delete).not.toHaveBeenCalled();
      expect(sftp.end).toHaveBeenCalledTimes(1);
    });

    it('does not fail a test whose probe was stored but could not be deleted', async () => {
      sftp.delete.mockRejectedValue(new Error('delete: permission denied'));

      await expect(client.testConnection(config)).resolves.toBeUndefined();
    });

    it('maps an authentication failure to INVALID_CREDENTIALS', async () => {
      sftp.connect.mockRejectedValue(
        new Error('getConnection: All configured authentication methods failed'),
      );

      const failure = await failureOf(() => client.testConnection(config));

      expect(failure.kind).toBe('INVALID_CREDENTIALS');
    });

    it('maps an unreachable host to CONNECTION_FAILED', async () => {
      sftp.connect.mockRejectedValue(new Error('getConnection: connect ETIMEDOUT'));

      const failure = await failureOf(() => client.testConnection(config));

      expect(failure.kind).toBe('CONNECTION_FAILED');
    });
  });
});
