import { Readable } from 'node:stream';

import { FileStorageError } from '../file-storage.error.js';
import { sftpDescriptor } from './sftp-descriptor.js';

const sftp = vi.hoisted(() => ({
  connect: vi.fn(),
  on: vi.fn(),
  mkdir: vi.fn(),
  put: vi.fn(),
  exists: vi.fn(),
  rename: vi.fn(),
  posixRename: vi.fn(),
  delete: vi.fn(),
  end: vi.fn(),
  sftp: { _extensions: {} as Record<string, string> },
}));

vi.mock('ssh2-sftp-client', () => ({
  default: vi.fn(function () {
    return sftp;
  }),
}));

const FINGERPRINT = `SHA256:${'A'.repeat(43)}`;
const secretOf = (overrides: Record<string, unknown> = {}): string =>
  JSON.stringify({
    host: 'sftp.example.com',
    port: 22,
    basePath: '/archive',
    hostKeyFingerprint: FINGERPRINT,
    credential: { type: 'PASSWORD', username: 'archiver', password: 'sftp-secret-plaintext' },
    ...overrides,
  });

describe('sftpDescriptor template', () => {
  const template = JSON.parse(sftpDescriptor.template) as Record<string, unknown>;

  it('carries every field the parser reads', () => {
    expect(Object.keys(template).sort()).toEqual([
      'basePath',
      'credential',
      'host',
      'hostKeyFingerprint',
      'port',
      'timeoutSeconds',
    ]);
    expect(template['timeoutSeconds']).toBe(20);
    expect(template['credential']).toEqual({ type: 'PASSWORD', username: '', password: '' });
  });

  it('does not pass parse, so an unedited template is never stored', () => {
    const thrown = (() => {
      try {
        sftpDescriptor.parse(sftpDescriptor.template);
      } catch (error) {
        return error as FileStorageError;
      }
    })();

    expect(thrown).toBeInstanceOf(FileStorageError);
    expect(thrown?.code).toBe('INVALID_SECRET');
    expect(thrown?.message).toContain('"host"');
  });

  it('passes parse once its placeholders are filled in', () => {
    const filled = {
      ...template,
      host: 'sftp.example.com',
      hostKeyFingerprint: FINGERPRINT,
      credential: { type: 'PASSWORD', username: 'u', password: 'p' },
    };

    expect(() => sftpDescriptor.parse(JSON.stringify(filled))).not.toThrow();
  });
});

describe('sftpDescriptor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sftp.connect.mockResolvedValue(undefined);
    sftp.mkdir.mockResolvedValue(undefined);
    sftp.put.mockResolvedValue(undefined);
    sftp.exists.mockResolvedValue(false);
    sftp.rename.mockResolvedValue(undefined);
    sftp.posixRename.mockResolvedValue(undefined);
    sftp.delete.mockResolvedValue(undefined);
    sftp.end.mockResolvedValue(undefined);
    sftp.sftp._extensions = { 'posix-rename@openssh.com': '1' };
  });

  describe('write', () => {
    const request = () => ({
      path: 'a/f.pdf',
      content: Readable.from([Buffer.from('x')]),
      onConflict: 'overwrite' as const,
    });

    it('parses the secret before contacting any server', async () => {
      const thrown = await sftpDescriptor
        .write(secretOf({ port: 70000 }), request())
        .catch((error: unknown) => error);

      expect(thrown).toBeInstanceOf(FileStorageError);
      expect((thrown as FileStorageError).code).toBe('INVALID_SECRET');
      expect(sftp.connect).not.toHaveBeenCalled();
    });

    it('writes under the base path of the secret', async () => {
      const result = await sftpDescriptor.write(secretOf(), request());

      expect(result).toEqual({ path: 'a/f.pdf', providerRef: '/archive/a/f.pdf' });
    });
  });

  describe('testConnection', () => {
    const PROBE = /^\/archive\/\.aurora-file-storage-probe-\d+-[0-9a-f]+$/;

    it('writes a probe at the root through the overwrite path and succeeds', async () => {
      const result = await sftpDescriptor.testConnection(secretOf());

      expect(result).toEqual({ success: true });
      expect(sftp.mkdir).toHaveBeenCalledWith('/archive', true);
      expect(sftp.posixRename).toHaveBeenCalledTimes(1);
      expect(sftp.posixRename.mock.calls[0]![1]).toMatch(PROBE);
      expect(sftp.rename).not.toHaveBeenCalled();
    });

    it('never deletes the probe', async () => {
      await sftpDescriptor.testConnection(secretOf());

      expect(sftp.delete).not.toHaveBeenCalled();
    });

    it('uses a different probe name on every test', async () => {
      await sftpDescriptor.testConnection(secretOf());
      await sftpDescriptor.testConnection(secretOf());

      expect(sftp.posixRename.mock.calls[0]![1]).not.toBe(sftp.posixRename.mock.calls[1]![1]);
    });

    it('probes the home folder when the base path is empty', async () => {
      await sftpDescriptor.testConnection(secretOf({ basePath: '' }));

      expect(sftp.posixRename.mock.calls[0]![1]).toMatch(/^\.aurora-file-storage-probe-/);
    });

    it('succeeds with a plain rename on a server without posix-rename', async () => {
      sftp.sftp._extensions = {};

      await expect(sftpDescriptor.testConnection(secretOf())).resolves.toEqual({ success: true });
      expect(sftp.rename).toHaveBeenCalledTimes(1);
      expect(sftp.posixRename).not.toHaveBeenCalled();
    });

    it('fails as WRITE_FAILED, instead of throwing, when the server rejects the rename', async () => {
      sftp.posixRename.mockRejectedValue(new Error('rename: Failure'));

      await expect(sftpDescriptor.testConnection(secretOf())).resolves.toEqual({
        success: false,
        errorCode: 'WRITE_FAILED',
      });
    });

    it.each([
      ['rejected credentials', 'getConnection: Authentication failure', 'INVALID_CREDENTIALS'],
      ['an unreachable host', 'getConnection: connect ECONNREFUSED', 'CONNECTION_FAILED'],
    ])(
      'reports %s as { success: false, errorCode } without throwing',
      async (_n, message, code) => {
        sftp.connect.mockRejectedValue(new Error(message));

        await expect(sftpDescriptor.testConnection(secretOf())).resolves.toEqual({
          success: false,
          errorCode: code,
        });
      },
    );

    it('reports a secret that no longer parses as INVALID_SECRET without contacting the server', async () => {
      await expect(sftpDescriptor.testConnection(secretOf({ port: 70000 }))).resolves.toEqual({
        success: false,
        errorCode: 'INVALID_SECRET',
      });
      expect(sftp.connect).not.toHaveBeenCalled();
    });

    it('inherits the inactivity timeout: a probe the server never answers fails as WRITE_FAILED', async () => {
      vi.useFakeTimers();
      try {
        sftp.posixRename.mockReturnValue(new Promise(() => undefined));

        const outcome = sftpDescriptor.testConnection(secretOf({ timeoutSeconds: 5 }));
        await vi.advanceTimersByTimeAsync(5_000);

        await expect(outcome).resolves.toEqual({ success: false, errorCode: 'WRITE_FAILED' });
        expect(sftp.end).toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('reports a host key mismatch as HOST_KEY_MISMATCH', async () => {
      sftp.connect.mockImplementation(async (options: { hostVerifier: (k: Buffer) => boolean }) => {
        options.hostVerifier(Buffer.from('other-key'));
        throw new Error('handshake failed');
      });

      await expect(sftpDescriptor.testConnection(secretOf())).resolves.toEqual({
        success: false,
        errorCode: 'HOST_KEY_MISMATCH',
      });
    });
  });
});
