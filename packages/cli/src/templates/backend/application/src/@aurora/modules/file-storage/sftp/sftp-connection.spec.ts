import { createHash } from 'node:crypto';

import { FileStorageError } from '../file-storage.error.js';
import { withSftpConnection } from './sftp-connection.js';
import type { SftpSecret } from './sftp-secret.js';

const sftp = vi.hoisted(() => ({
  connect: vi.fn(),
  on: vi.fn(),
  end: vi.fn(),
  client: { end: vi.fn() },
}));

vi.mock('ssh2-sftp-client', () => ({
  default: vi.fn(function () {
    return sftp;
  }),
}));

const fingerprintOf = (key: Buffer): string =>
  `SHA256:${createHash('sha256').update(key).digest('base64').replace(/=+$/, '')}`;
const HOST_KEY = Buffer.from('presented-host-key');
const secret: SftpSecret = {
  host: 'sftp.example.com',
  port: 2222,
  basePath: '/archive',
  username: 'archiver',
  password: 'sftp-secret-plaintext',
  hostKeyFingerprint: fingerprintOf(HOST_KEY),
  timeoutSeconds: 20,
};

type HostVerifier = (key: Buffer) => boolean;

const failureOf = async (action: () => Promise<unknown>): Promise<FileStorageError> => {
  const thrown = await action().catch((error: unknown) => error);
  expect(thrown).toBeInstanceOf(FileStorageError);
  return thrown as FileStorageError;
};

describe('withSftpConnection', () => {
  const noop = async (): Promise<void> => undefined;

  beforeEach(() => {
    vi.clearAllMocks();
    sftp.on.mockReset();
    sftp.connect.mockResolvedValue(undefined);
    sftp.end.mockResolvedValue(undefined);
  });

  it('connects with the stored settings, a ready timeout and a keepalive', async () => {
    await withSftpConnection(secret, noop);

    expect(sftp.connect).toHaveBeenCalledWith({
      host: 'sftp.example.com',
      port: 2222,
      username: 'archiver',
      password: 'sftp-secret-plaintext',
      readyTimeout: 20_000,
      keepaliveInterval: 10_000,
      keepaliveCountMax: 3,
      hostVerifier: expect.any(Function),
    });
  });

  it('derives the ready timeout from timeoutSeconds', async () => {
    await withSftpConnection({ ...secret, timeoutSeconds: 7 }, noop);

    expect(sftp.connect.mock.calls[0]![0].readyTimeout).toBe(7_000);
  });

  it('fails as CONNECTION_FAILED when the SFTP subsystem never answers after authentication', async () => {
    vi.useFakeTimers();
    try {
      let onReady: (() => void) | undefined;
      sftp.on.mockImplementation((event: string, handler: () => void) => {
        if (event === 'ready') onReady = handler;
      });
      // ssh2 clears readyTimeout at login; the library then asks for the subsystem with no timer.
      sftp.connect.mockImplementation(() => {
        onReady?.();
        return new Promise(() => undefined);
      });
      const operation = vi.fn();

      const outcome = withSftpConnection({ ...secret, timeoutSeconds: 4 }, operation).catch(
        (error: unknown) => error,
      );
      await vi.advanceTimersByTimeAsync(3_999);
      expect(sftp.client.end).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      const failure = (await outcome) as FileStorageError;

      expect(failure).toBeInstanceOf(FileStorageError);
      expect(failure.code).toBe('CONNECTION_FAILED');
      expect(sftp.client.end).toHaveBeenCalled();
      expect(operation).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not arm the startup timer for a connection that settled', async () => {
    vi.useFakeTimers();
    try {
      sftp.on.mockImplementation((event: string, handler: () => void) => {
        if (event === 'ready') handler();
      });

      await withSftpConnection(secret, noop);
      sftp.client.end.mockClear();
      await vi.advanceTimersByTimeAsync(120_000);

      expect(sftp.client.end).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not wait forever for a connection that never closes', async () => {
    vi.useFakeTimers();
    try {
      sftp.end.mockReturnValue(new Promise(() => undefined));

      const outcome = withSftpConnection({ ...secret, timeoutSeconds: 3 }, async () => 'done');
      await vi.advanceTimersByTimeAsync(3_000);

      await expect(outcome).resolves.toBe('done');
    } finally {
      vi.useRealTimers();
    }
  });

  it('returns what the operation returns and closes the connection after it', async () => {
    const order: string[] = [];
    sftp.end.mockImplementation(async () => {
      order.push('end');
    });

    const result = await withSftpConnection(secret, async () => {
      order.push('operation');
      return 'done';
    });

    expect(result).toBe('done');
    expect(order).toEqual(['operation', 'end']);
  });

  it('closes the connection when the operation throws, and rethrows its error', async () => {
    const boom = new Error('operation failed');

    await expect(
      withSftpConnection(secret, async () => {
        throw boom;
      }),
    ).rejects.toBe(boom);
    expect(sftp.end).toHaveBeenCalledTimes(1);
  });

  it('does not turn a failure to close into a failed operation', async () => {
    sftp.end.mockRejectedValue(new Error('end: socket already closed'));

    await expect(withSftpConnection(secret, async () => 'ok')).resolves.toBe('ok');
  });

  it('never runs the operation, and still releases the client, when the connection fails', async () => {
    sftp.connect.mockRejectedValue(new Error('getConnection: connect ECONNREFUSED'));
    const operation = vi.fn(noop);

    await failureOf(() => withSftpConnection(secret, operation));

    expect(operation).not.toHaveBeenCalled();
    expect(sftp.end).toHaveBeenCalledTimes(1);
  });

  describe('host key verification', () => {
    const hostVerifier = async (config: SftpSecret = secret): Promise<HostVerifier> => {
      await withSftpConnection(config, noop);
      return (sftp.connect.mock.calls.at(-1)![0] as { hostVerifier: HostVerifier }).hostVerifier;
    };

    it('passes a verifier without hostHash, so ssh2 hands over the raw key', async () => {
      await withSftpConnection(secret, noop);

      const options = sftp.connect.mock.calls[0]![0] as Record<string, unknown>;
      expect(options['hostVerifier']).toBeTypeOf('function');
      expect(options).not.toHaveProperty('hostHash');
    });

    it('accepts the key whose SHA-256 matches the fingerprint', async () => {
      expect((await hostVerifier())(HOST_KEY)).toBe(true);
    });

    it('rejects any other key', async () => {
      expect((await hostVerifier())(Buffer.from('another-host-key'))).toBe(false);
    });

    it('rejects a key against a fingerprint of another length, without throwing', async () => {
      const verify = await hostVerifier({ ...secret, hostKeyFingerprint: 'SHA256:short' });

      expect(verify(HOST_KEY)).toBe(false);
    });

    it('maps a rejected host key to HOST_KEY_MISMATCH, whatever message ssh2 gives', async () => {
      sftp.connect.mockImplementation(async (options: { hostVerifier: HostVerifier }) => {
        options.hostVerifier(Buffer.from('another-host-key'));
        throw new Error('getConnection: Handshake failed: no matching host key format');
      });
      const operation = vi.fn(noop);

      const failure = await failureOf(() => withSftpConnection(secret, operation));

      expect(failure.code).toBe('HOST_KEY_MISMATCH');
      expect(failure.kind).toBe('CONFIGURATION');
      expect(operation).not.toHaveBeenCalled();
    });

    it('does not mistake a network failure after an accepted key for a host key problem', async () => {
      sftp.connect.mockImplementation(async (options: { hostVerifier: HostVerifier }) => {
        options.hostVerifier(HOST_KEY);
        throw new Error('getConnection: read ECONNRESET');
      });

      const failure = await failureOf(() => withSftpConnection(secret, noop));

      expect(failure.code).toBe('CONNECTION_FAILED');
    });
  });

  describe('connection error classification', () => {
    it.each([
      ['an authentication failure', 'getConnection: All configured authentication methods failed'],
      ['a refused login', 'getConnection: Authentication failure'],
    ])('maps %s to CONFIGURATION / INVALID_CREDENTIALS', async (_name, message) => {
      sftp.connect.mockRejectedValue(new Error(message));

      const failure = await failureOf(() => withSftpConnection(secret, noop));

      expect(failure.code).toBe('INVALID_CREDENTIALS');
      expect(failure.kind).toBe('CONFIGURATION');
    });

    it.each([
      ['a refused connection', 'getConnection: connect ECONNREFUSED 10.0.0.1:2222'],
      ['a handshake timeout', 'getConnection: Timed out while waiting for handshake'],
      ['an unknown host', 'getConnection: getaddrinfo ENOTFOUND sftp.example.com'],
    ])('maps %s to TRANSPORT / CONNECTION_FAILED', async (_name, message) => {
      sftp.connect.mockRejectedValue(new Error(message));

      const failure = await failureOf(() => withSftpConnection(secret, noop));

      expect(failure.code).toBe('CONNECTION_FAILED');
      expect(failure.kind).toBe('TRANSPORT');
    });

    it('never puts the password, the user or the host in the message', async () => {
      const leaks = [
        'sftp-secret-plaintext',
        'archiver',
        'sftp.example.com',
        fingerprintOf(HOST_KEY),
      ];
      sftp.connect.mockRejectedValue(
        new Error(
          'getConnection: login archiver:sftp-secret-plaintext@sftp.example.com refused (Authentication failure)',
        ),
      );
      const authFailure = await failureOf(() => withSftpConnection(secret, noop));
      sftp.connect.mockRejectedValue(
        new Error('read ECONNRESET archiver:sftp-secret-plaintext@sftp.example.com'),
      );
      const networkFailure = await failureOf(() => withSftpConnection(secret, noop));
      sftp.connect.mockImplementation(async (options: { hostVerifier: HostVerifier }) => {
        options.hostVerifier(Buffer.from('another-host-key'));
        throw new Error('x');
      });
      const keyFailure = await failureOf(() => withSftpConnection(secret, noop));

      for (const failure of [authFailure, networkFailure, keyFailure]) {
        for (const leaked of leaks) {
          expect(failure.message).not.toContain(leaked);
        }
      }
    });
  });
});
