import { PassThrough, Readable } from 'node:stream';

import { FileStorageError } from '../file-storage.error.js';
import type { SftpSecret } from './sftp-secret.js';
import { writeToSftp } from './sftp-write.js';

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
  // The ssh2 wrapper; `_extensions` is what the server advertised in its SFTP handshake.
  sftp: { _extensions: {} as Record<string, string> },
}));

vi.mock('ssh2-sftp-client', () => ({
  default: vi.fn(function () {
    return sftp;
  }),
}));

const secret: SftpSecret = {
  host: 'sftp.example.com',
  port: 22,
  basePath: '/archive',
  username: 'archiver',
  password: 'sftp-secret-plaintext',
  hostKeyFingerprint: `SHA256:${'A'.repeat(43)}`,
  timeoutSeconds: 20,
};
const TEMP = /^\/archive\/2026\/11\/\.invoice\.pdf\.[0-9a-f]+\.aurora-tmp$/;
const TARGET = '/archive/2026/11/invoice.pdf';

const request = (onConflict: 'fail' | 'overwrite', path = '2026/11/invoice.pdf') => ({
  path,
  content: Readable.from([Buffer.from('%PDF-1.7')]),
  onConflict,
});

const failureOf = async (action: () => Promise<unknown>): Promise<FileStorageError> => {
  const thrown = await action().catch((error: unknown) => error);
  expect(thrown).toBeInstanceOf(FileStorageError);
  return thrown as FileStorageError;
};

describe('writeToSftp', () => {
  let calls: string[];

  beforeEach(() => {
    vi.clearAllMocks();
    calls = [];
    const record = (name: string) => async () => {
      calls.push(name);
    };
    sftp.connect.mockResolvedValue(undefined);
    sftp.mkdir.mockImplementation(record('mkdir'));
    sftp.put.mockImplementation(record('put'));
    sftp.exists.mockResolvedValue(false);
    sftp.rename.mockImplementation(record('rename'));
    sftp.posixRename.mockImplementation(record('posixRename'));
    sftp.delete.mockImplementation(record('delete'));
    sftp.end.mockResolvedValue(undefined);
    sftp.sftp._extensions = { 'posix-rename@openssh.com': '1' };
  });

  it('creates the parent folders under the base, uploads to a temporary name, then renames', async () => {
    const result = await writeToSftp(secret, request('fail'));

    expect(sftp.mkdir).toHaveBeenCalledWith('/archive/2026/11', true);
    expect(sftp.put.mock.calls[0]![1]).toMatch(TEMP);
    expect(sftp.rename).toHaveBeenCalledWith(sftp.put.mock.calls[0]![1], TARGET);
    expect(calls).toEqual(['mkdir', 'put', 'rename']);
    expect(result).toEqual({ path: '2026/11/invoice.pdf', providerRef: TARGET });
  });

  it('streams the request content to the upload', async () => {
    const input = request('fail');

    await writeToSftp(secret, input);

    const uploaded = sftp.put.mock.calls[0]![0] as Readable;
    const received: Buffer[] = [];
    for await (const chunk of uploaded) received.push(chunk as Buffer);

    expect(Buffer.concat(received).toString()).toBe('%PDF-1.7');
  });

  it('uses a different temporary name on every write', async () => {
    await writeToSftp(secret, request('fail'));
    await writeToSftp(secret, request('fail'));

    expect(sftp.put.mock.calls[0]![1]).not.toBe(sftp.put.mock.calls[1]![1]);
  });

  it('resolves a path under a relative base without a leading slash, and in the root of "/"', async () => {
    await writeToSftp({ ...secret, basePath: '' }, request('fail', 'f.pdf'));
    expect(sftp.mkdir).not.toHaveBeenCalled();
    expect(sftp.rename).toHaveBeenLastCalledWith(expect.stringMatching(/^\.f\.pdf\./), 'f.pdf');

    await writeToSftp({ ...secret, basePath: '/' }, request('fail', 'd/f.pdf'));
    expect(sftp.mkdir).toHaveBeenLastCalledWith('/d', true);
    expect(sftp.rename).toHaveBeenLastCalledWith(
      expect.stringMatching(/^\/d\/\.f\.pdf\./),
      '/d/f.pdf',
    );
  });

  describe('onConflict fail', () => {
    it('renames with a plain rename, never posixRename', async () => {
      await writeToSftp(secret, request('fail'));

      expect(sftp.rename).toHaveBeenCalledTimes(1);
      expect(sftp.posixRename).not.toHaveBeenCalled();
    });

    it('rejects early with TARGET_EXISTS, before uploading anything', async () => {
      sftp.exists.mockResolvedValue('-');

      const failure = await failureOf(() => writeToSftp(secret, request('fail')));

      expect(sftp.exists).toHaveBeenCalledWith(TARGET);
      expect(failure.code).toBe('TARGET_EXISTS');
      expect(failure.kind).toBe('CONFLICT');
      expect(sftp.put).not.toHaveBeenCalled();
      expect(sftp.delete).not.toHaveBeenCalled();
    });

    it('rejects with TARGET_EXISTS after a lost race, deleting only its temporary file', async () => {
      sftp.exists.mockResolvedValueOnce(false).mockResolvedValueOnce('-');
      sftp.rename.mockRejectedValue(new Error('rename: Failure'));

      const failure = await failureOf(() => writeToSftp(secret, request('fail')));

      expect(failure.code).toBe('TARGET_EXISTS');
      expect(sftp.delete).toHaveBeenCalledTimes(1);
      expect(sftp.delete.mock.calls[0]![0]).toBe(sftp.put.mock.calls[0]![1]);
      expect(sftp.delete).not.toHaveBeenCalledWith(TARGET);
    });

    it('reports WRITE_FAILED when the rename fails and the target still does not exist', async () => {
      sftp.rename.mockRejectedValue(new Error('rename: Permission denied'));

      const failure = await failureOf(() => writeToSftp(secret, request('fail')));

      expect(failure.code).toBe('WRITE_FAILED');
      expect(failure.kind).toBe('TRANSPORT');
      expect(sftp.delete).toHaveBeenCalledTimes(1);
    });
  });

  describe('onConflict overwrite', () => {
    it('replaces the target with posixRename, never checking, renaming or deleting it', async () => {
      const result = await writeToSftp(secret, request('overwrite'));

      expect(sftp.posixRename).toHaveBeenCalledWith(sftp.put.mock.calls[0]![1], TARGET);
      expect(sftp.rename).not.toHaveBeenCalled();
      expect(sftp.exists).not.toHaveBeenCalled();
      expect(sftp.delete).not.toHaveBeenCalled();
      expect(calls).toEqual(['mkdir', 'put', 'posixRename']);
      expect(result.providerRef).toBe(TARGET);
    });

    it('reports WRITE_FAILED, never a conflict, when posixRename itself fails', async () => {
      sftp.posixRename.mockRejectedValue(new Error('rename: Failure'));

      const failure = await failureOf(() => writeToSftp(secret, request('overwrite')));

      expect(failure.code).toBe('WRITE_FAILED');
      expect(failure.kind).toBe('TRANSPORT');
      expect(sftp.delete.mock.calls).toEqual([[sftp.put.mock.calls[0]![1]]]);
    });

    describe('when the server does not advertise posix-rename', () => {
      const BACKUP = /^\/archive\/2026\/11\/\.invoice\.pdf\.[0-9a-f]+\.aurora-bak$/;

      beforeEach(() => {
        sftp.sftp._extensions = {};
      });

      it('renames the temporary file straight to a target that does not exist', async () => {
        const result = await writeToSftp(secret, request('overwrite'));

        expect(sftp.exists).toHaveBeenCalledWith(TARGET);
        expect(sftp.rename).toHaveBeenCalledTimes(1);
        expect(sftp.rename).toHaveBeenCalledWith(sftp.put.mock.calls[0]![1], TARGET);
        expect(sftp.posixRename).not.toHaveBeenCalled();
        expect(sftp.delete).not.toHaveBeenCalled();
        expect(result).toEqual({ path: '2026/11/invoice.pdf', providerRef: TARGET });
      });

      it('moves an existing target aside, swaps the new file in, then deletes the backup', async () => {
        sftp.exists.mockResolvedValue('-');

        const result = await writeToSftp(secret, request('overwrite'));

        const temporary = sftp.put.mock.calls[0]![1];
        const backup = sftp.rename.mock.calls[0]![1] as string;
        expect(backup).toMatch(BACKUP);
        expect(sftp.rename.mock.calls).toEqual([
          [TARGET, backup],
          [temporary, TARGET],
        ]);
        expect(sftp.delete.mock.calls).toEqual([[backup]]);
        expect(sftp.posixRename).not.toHaveBeenCalled();
        expect(calls).toEqual(['mkdir', 'put', 'rename', 'rename', 'delete']);
        expect(result.providerRef).toBe(TARGET);
      });

      it('restores the previous file and deletes the temporary one when the swap fails', async () => {
        sftp.exists.mockResolvedValue('-');
        sftp.rename
          .mockImplementationOnce(async () => undefined)
          .mockRejectedValueOnce(new Error('rename: Failure'));

        const failure = await failureOf(() => writeToSftp(secret, request('overwrite')));

        const temporary = sftp.put.mock.calls[0]![1];
        const backup = sftp.rename.mock.calls[0]![1] as string;
        expect(failure.code).toBe('WRITE_FAILED');
        expect(failure.kind).toBe('TRANSPORT');
        expect(sftp.rename.mock.calls).toEqual([
          [TARGET, backup],
          [temporary, TARGET],
          [backup, TARGET],
        ]);
        expect(sftp.delete.mock.calls).toEqual([[temporary]]);
      });

      it('still deletes the temporary file when moving the target aside fails', async () => {
        sftp.exists.mockResolvedValue('-');
        sftp.rename.mockRejectedValueOnce(new Error('rename: Permission denied'));

        const failure = await failureOf(() => writeToSftp(secret, request('overwrite')));

        expect(failure.code).toBe('WRITE_FAILED');
        expect(sftp.rename).toHaveBeenCalledTimes(1);
        expect(sftp.delete.mock.calls).toEqual([[sftp.put.mock.calls[0]![1]]]);
      });

      it('succeeds when the leftover backup cannot be deleted', async () => {
        sftp.exists.mockResolvedValue('-');
        sftp.delete.mockRejectedValue(new Error('delete: Permission denied'));

        const result = await writeToSftp(secret, request('overwrite'));

        expect(result.providerRef).toBe(TARGET);
        expect(sftp.rename).toHaveBeenCalledTimes(2);
      });

      it('reports WRITE_FAILED and deletes the temporary file when the target check fails', async () => {
        sftp.exists.mockRejectedValue(new Error('exists: connection lost'));

        const failure = await failureOf(() => writeToSftp(secret, request('overwrite')));

        expect(failure.code).toBe('WRITE_FAILED');
        expect(sftp.rename).not.toHaveBeenCalled();
        expect(sftp.delete.mock.calls).toEqual([[sftp.put.mock.calls[0]![1]]]);
      });
    });
  });

  describe('failures', () => {
    it('deletes only its own temporary file when the upload fails', async () => {
      sftp.put.mockRejectedValue(new Error('put: disk full'));

      const failure = await failureOf(() => writeToSftp(secret, request('fail')));

      expect(failure.code).toBe('WRITE_FAILED');
      expect(sftp.delete.mock.calls).toEqual([[sftp.put.mock.calls[0]![1]]]);
      expect(sftp.rename).not.toHaveBeenCalled();
    });

    it('reports WRITE_FAILED when the folders cannot be created, and uploads nothing', async () => {
      sftp.mkdir.mockRejectedValue(new Error('mkdir: permission denied'));

      const failure = await failureOf(() => writeToSftp(secret, request('fail')));

      expect(failure.code).toBe('WRITE_FAILED');
      expect(sftp.put).not.toHaveBeenCalled();
    });

    it('still reports the write failure when the temporary file cannot be deleted', async () => {
      sftp.put.mockRejectedValue(new Error('put: disk full'));
      sftp.delete.mockRejectedValue(new Error('delete: no such file'));

      const failure = await failureOf(() => writeToSftp(secret, request('overwrite')));

      expect(failure.code).toBe('WRITE_FAILED');
    });

    it('reports WRITE_FAILED when the target check itself fails', async () => {
      sftp.exists.mockRejectedValue(new Error('exists: connection lost'));

      const failure = await failureOf(() => writeToSftp(secret, request('fail')));

      expect(failure.code).toBe('WRITE_FAILED');
      expect(sftp.put).not.toHaveBeenCalled();
    });

    it('closes the connection after a success and after a failure', async () => {
      await writeToSftp(secret, request('fail'));
      sftp.put.mockRejectedValue(new Error('put: disk full'));
      await failureOf(() => writeToSftp(secret, request('fail')));

      expect(sftp.end).toHaveBeenCalledTimes(2);
    });

    it('never puts a library message, path or credential in a write failure', async () => {
      sftp.put.mockRejectedValue(
        new Error(
          'put: archiver:sftp-secret-plaintext cannot write /archive/2026/11 on sftp.example.com',
        ),
      );

      const failure = await failureOf(() => writeToSftp(secret, request('fail')));

      for (const leaked of ['sftp-secret-plaintext', 'archiver', 'sftp.example.com', '/archive']) {
        expect(failure.message).not.toContain(leaked);
      }
    });
  });
  describe('inactivity timeout', () => {
    const never = (): Promise<never> => new Promise(() => undefined);
    const shortSecret = { ...secret, timeoutSeconds: 5 };

    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    // Settles the write outcome without leaving an unhandled rejection while timers advance.
    const settle = (action: Promise<unknown>) => {
      const outcome = action.then(
        () => undefined,
        (error: unknown) => error,
      );
      return outcome as Promise<FileStorageError>;
    };

    it('fails a stalled put as WRITE_FAILED after the window and ends the client', async () => {
      sftp.put.mockImplementation(never);

      const outcome = settle(writeToSftp(shortSecret, request('fail')));
      await vi.advanceTimersByTimeAsync(4_999);
      expect(sftp.end).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      const failure = await outcome;

      expect(failure).toBeInstanceOf(FileStorageError);
      expect(failure.code).toBe('WRITE_FAILED');
      expect(failure.kind).toBe('TRANSPORT');
      expect(sftp.end).toHaveBeenCalled();
      expect(sftp.rename).not.toHaveBeenCalled();
    });

    it('does not time out an upload that keeps handing over chunks past the window', async () => {
      const content = new PassThrough();
      let received = 0;
      sftp.put.mockImplementation(async (stream: Readable) => {
        for await (const chunk of stream) received += (chunk as Buffer).length;
      });

      const outcome = writeToSftp(shortSecret, {
        path: '2026/11/invoice.pdf',
        content,
        onConflict: 'fail',
      });
      for (let i = 0; i < 4; i++) {
        content.write(Buffer.from('chunk'));
        await vi.advanceTimersByTimeAsync(4_000);
      }
      content.end();

      await expect(outcome).resolves.toEqual({ path: '2026/11/invoice.pdf', providerRef: TARGET });
      expect(received).toBe(20);
      expect(sftp.end).toHaveBeenCalledTimes(1);
    });

    // A consumer that takes one 254 KiB read every `delayMs`, like ssh2 sending a WRITE packet per ack.
    const slowConsume = (stream: Readable, delayMs: number, stopAfterReads = Infinity) =>
      new Promise<number>((resolve, reject) => {
        let total = 0;
        let reads = 0;
        let busy = false;
        const step = (): void => {
          if (busy || reads >= stopAfterReads) return;
          const chunk = stream.read(254 * 1024) as Buffer | null;
          if (chunk === null) return;
          reads += 1;
          total += chunk.length;
          busy = true;
          setTimeout(() => {
            busy = false;
            step();
          }, delayMs);
        };
        stream.on('readable', step);
        stream.on('end', () => resolve(total));
        stream.on('error', reject);
      });

    it('does not time out one large chunk the server accepts slowly, packet by packet', async () => {
      const size = 1024 * 1024;
      let uploaded = 0;
      sftp.put.mockImplementation(async (stream: Readable) => {
        uploaded = await slowConsume(stream, 4_999);
      });

      const outcome = writeToSftp(shortSecret, {
        path: '2026/11/invoice.pdf',
        content: Readable.from([Buffer.alloc(size, 1)]),
        onConflict: 'fail',
      });
      const settled = settle(outcome);
      for (let i = 0; i < 40; i++) await vi.advanceTimersByTimeAsync(4_999);

      expect(await settled).toBeUndefined();
      expect(uploaded).toBe(size);
      expect(sftp.end).toHaveBeenCalledTimes(1);
    });

    it('fails as WRITE_FAILED when the consumer stops accepting data', async () => {
      sftp.put.mockImplementation(async (stream: Readable) => {
        await slowConsume(stream, 1_000, 1);
      });

      const outcome = settle(
        writeToSftp(shortSecret, {
          path: '2026/11/invoice.pdf',
          content: Readable.from([Buffer.alloc(1024 * 1024, 1)]),
          onConflict: 'fail',
        }),
      );
      await vi.advanceTimersByTimeAsync(5_001);
      const failure = await outcome;

      expect(failure.code).toBe('WRITE_FAILED');
      expect(sftp.end).toHaveBeenCalled();
    });

    it('propagates an error of the content stream to the upload', async () => {
      sftp.put.mockImplementation(async (stream: Readable) => {
        for await (const chunk of stream) void chunk;
      });
      const content = new Readable({ read() {} });

      const outcome = settle(
        writeToSftp(shortSecret, { path: '2026/11/invoice.pdf', content, onConflict: 'fail' }),
      );
      content.destroy(new Error('source broke'));
      const failure = await outcome;

      expect(failure.code).toBe('WRITE_FAILED');
      expect(sftp.rename).not.toHaveBeenCalled();
    });

    it('leaves no timer armed after a successful write', async () => {
      await writeToSftp(shortSecret, request('fail'));
      expect(sftp.end).toHaveBeenCalledTimes(1);

      await vi.advanceTimersByTimeAsync(60_000);

      expect(sftp.end).toHaveBeenCalledTimes(1);
    });

    it('fails an upload whose content stream stalls for a whole window', async () => {
      const content = new PassThrough();
      sftp.put.mockImplementation(async (stream: Readable) => {
        for await (const chunk of stream) void chunk;
      });

      const outcome = settle(
        writeToSftp(shortSecret, { path: '2026/11/invoice.pdf', content, onConflict: 'fail' }),
      );
      content.write(Buffer.from('chunk'));
      await vi.advanceTimersByTimeAsync(4_000);
      content.write(Buffer.from('chunk'));
      await vi.advanceTimersByTimeAsync(5_000);
      const failure = await outcome;

      expect(failure.code).toBe('WRITE_FAILED');
      expect(sftp.end).toHaveBeenCalled();
    });

    it.each(['mkdir', 'rename', 'posixRename', 'exists'] as const)(
      'fails a stalled %s as WRITE_FAILED without hanging in the cleanup',
      async (method) => {
        sftp[method].mockImplementation(never);
        // The cleanup runs on a dead client: it must not wait for these either.
        sftp.delete.mockImplementation(never);

        const onConflict = method === 'posixRename' ? 'overwrite' : 'fail';
        const outcome = settle(writeToSftp(shortSecret, request(onConflict)));
        await vi.advanceTimersByTimeAsync(5_000);
        const failure = await outcome;

        expect(failure.code).toBe('WRITE_FAILED');
        expect(failure.kind).toBe('TRANSPORT');
        expect(sftp.end).toHaveBeenCalled();
      },
    );

    describe('overwrite on a server without posix-rename', () => {
      const nthRename = (n: number) => (): Promise<void> => {
        const stalls = sftp.rename.mock.calls.length === n;
        return stalls ? never() : Promise.resolve();
      };

      beforeEach(() => {
        sftp.sftp._extensions = {};
        sftp.exists.mockResolvedValue('-');
        // Anything run after the expiry would show here: the cleanup must not reach a dead client.
        sftp.delete.mockImplementation(never);
      });

      it('fails a stalled target check and sends nothing after the expiry', async () => {
        sftp.exists.mockImplementation(never);

        const outcome = settle(writeToSftp(shortSecret, request('overwrite')));
        await vi.advanceTimersByTimeAsync(5_000);
        const failure = await outcome;

        expect(failure.code).toBe('WRITE_FAILED');
        expect(failure.kind).toBe('TRANSPORT');
        expect(sftp.end).toHaveBeenCalled();
        expect(sftp.rename).not.toHaveBeenCalled();
        expect(sftp.delete).not.toHaveBeenCalled();
      });

      it('fails a stalled rename to a missing target and sends nothing after the expiry', async () => {
        sftp.exists.mockResolvedValue(false);
        sftp.rename.mockImplementation(never);

        const outcome = settle(writeToSftp(shortSecret, request('overwrite')));
        await vi.advanceTimersByTimeAsync(5_000);
        const failure = await outcome;

        expect(failure.code).toBe('WRITE_FAILED');
        expect(failure.kind).toBe('TRANSPORT');
        expect(sftp.end).toHaveBeenCalled();
        expect(sftp.rename).toHaveBeenCalledTimes(1);
        expect(sftp.delete).not.toHaveBeenCalled();
      });

      it('fails a stalled move of the target aside and sends nothing after the expiry', async () => {
        sftp.rename.mockImplementation(never);

        const outcome = settle(writeToSftp(shortSecret, request('overwrite')));
        await vi.advanceTimersByTimeAsync(5_000);
        const failure = await outcome;

        expect(failure.code).toBe('WRITE_FAILED');
        expect(failure.kind).toBe('TRANSPORT');
        expect(sftp.end).toHaveBeenCalled();
        expect(sftp.rename).toHaveBeenCalledTimes(1);
        expect(sftp.delete).not.toHaveBeenCalled();
      });

      it('fails a stalled swap without restoring the backup or cleaning up on the dead client', async () => {
        sftp.rename.mockImplementation(nthRename(2));

        const outcome = settle(writeToSftp(shortSecret, request('overwrite')));
        await vi.advanceTimersByTimeAsync(5_000);
        const failure = await outcome;

        expect(failure.code).toBe('WRITE_FAILED');
        expect(failure.kind).toBe('TRANSPORT');
        expect(sftp.end).toHaveBeenCalled();
        expect(sftp.rename).toHaveBeenCalledTimes(2);
        expect(sftp.delete).not.toHaveBeenCalled();
      });

      it('still succeeds when only the backup delete stalls, after ending the client', async () => {
        const outcome = settle(writeToSftp(shortSecret, request('overwrite')));
        await vi.advanceTimersByTimeAsync(5_000);

        // The new file is already in place: the stall costs a leftover backup, not the write.
        expect(await outcome).toBeUndefined();
        expect(sftp.rename).toHaveBeenCalledTimes(2);
        expect(sftp.delete).toHaveBeenCalledTimes(1);
        expect(sftp.end).toHaveBeenCalled();
      });
    });
  });
});
