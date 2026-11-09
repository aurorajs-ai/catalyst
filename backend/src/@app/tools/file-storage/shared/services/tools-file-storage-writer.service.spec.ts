// The writer service validates the path, reads the PERSISTED row, decrypts the secret and hands it
// only to the descriptor. Encryption runs for real; the descriptor and the persistence are fakes.
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';

import { ToolsFindFileStorageByIdService } from '@app/tools/file-storage/application/find/tools-find-file-storage-by-id.service.js';
import {
  FILE_STORAGE_ERROR_CODE,
  FILE_STORAGE_ERROR_KIND,
  FileStorageCatalogProviders,
  FileStorageError,
} from '@aurora/modules/file-storage/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { FileStorageCatalogProvidersService } from '@config/file-storage/file-storage-catalog-providers.service.js';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsFileStorageConnectionTestService } from './tools-file-storage-connection-test.service.js';
import { ToolsFileStorageWriterService } from './tools-file-storage-writer.service.js';

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const SECRET = '{"host":"sftp.acme.example","credential":{"password":"TOP-SECRET-PASSWORD"}}';

describe('ToolsFileStorageWriterService', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-file-storage-writer-keys-'));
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

  let service: ToolsFileStorageWriterService;
  const findByIdService = { main: vi.fn() };
  const connectionTest = { main: vi.fn() };
  const write = vi.fn();
  const providers = { descriptor: vi.fn() };

  const persisted = (overrides: Record<string, unknown> = {}) => ({
    id: ID,
    provider: 'SFTP',
    secret: Crypt.encryptWithAuroraPublicKey(SECRET),
    status: 'VERIFIED',
    ...overrides,
  });
  const request = (path: string, onConflict: 'fail' | 'overwrite' = 'fail') => ({
    path,
    content: Readable.from([Buffer.from('%PDF')]),
    onConflict,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    write.mockResolvedValue({ path: '2026/11/a.pdf', providerRef: '/base/2026/11/a.pdf' });
    providers.descriptor.mockReturnValue({ write });
    findByIdService.main.mockResolvedValue(persisted());

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsFileStorageWriterService,
        { provide: ToolsFindFileStorageByIdService, useValue: findByIdService },
        { provide: ToolsFileStorageConnectionTestService, useValue: connectionTest },
        { provide: FileStorageCatalogProviders, useValue: providers },
      ],
    }).compile();

    service = moduleRef.get(ToolsFileStorageWriterService);
  });

  describe('write', () => {
    it('hands the DECRYPTED secret and the request to the descriptor and returns its result', async () => {
      const req = request('2026/11/a.pdf', 'overwrite');

      const result = await service.write(ID, req);

      expect(result).toEqual({ path: '2026/11/a.pdf', providerRef: '/base/2026/11/a.pdf' });
      expect(providers.descriptor).toHaveBeenCalledWith('SFTP');
      expect(write).toHaveBeenCalledWith(SECRET, req);
    });

    it.each([
      ['an empty path', ''],
      ['a leading slash', '/etc/passwd'],
      ['a backslash', 'a\\b.pdf'],
      ['a dot segment', 'a/./b.pdf'],
      ['a parent segment', '../outside.pdf'],
      ['a parent segment in the middle', 'a/../../b.pdf'],
      ['an empty segment', 'a//b.pdf'],
      ['a trailing slash', 'a/b/'],
      ['a control character', 'a/b\u0000.pdf'],
      ['a newline', 'a/b\n.pdf'],
    ])(
      'rejects %s as a plain caller error before reading the catalog or any server',
      async (_l, path) => {
        const failure = await service.write(ID, request(path)).catch((e: unknown) => e);

        expect(failure).toBeInstanceOf(Error);
        expect(failure).not.toBeInstanceOf(FileStorageError);
        expect(findByIdService.main).not.toHaveBeenCalled();
        expect(write).not.toHaveBeenCalled();
      },
    );

    it('accepts names that merely contain dots', async () => {
      await service.write(ID, request('2026/11/.hidden..name.v1.pdf'));

      expect(write).toHaveBeenCalledTimes(1);
    });

    it('rejects an unknown id with the translated not-found error', async () => {
      findByIdService.main.mockResolvedValue(null);

      const failure = await service.write(ID, request('a.pdf')).catch((e: unknown) => e);

      expect(failure).toBeInstanceOf(NotFoundException);
      expect((failure as NotFoundException).getResponse()).toMatchObject({
        translation: 'tools.error.fileStorageNotFound',
      });
      expect(write).not.toHaveBeenCalled();
    });

    it('answers CONFIGURATION / INVALID_CREDENTIALS for a secret it cannot decrypt, without a provider call or the secret', async () => {
      findByIdService.main.mockResolvedValue(persisted({ secret: 'NOT-A-CIPHERTEXT' }));

      const failure = (await service
        .write(ID, request('a.pdf'))
        .catch((e: unknown) => e)) as FileStorageError;

      expect(failure).toBeInstanceOf(FileStorageError);
      expect(failure.kind).toBe(FILE_STORAGE_ERROR_KIND.CONFIGURATION);
      expect(failure.code).toBe(FILE_STORAGE_ERROR_CODE.INVALID_CREDENTIALS);
      expect(failure.message).not.toContain('NOT-A-CIPHERTEXT');
      expect(providers.descriptor).not.toHaveBeenCalled();
    });

    it('lets the INVALID_SECRET of a secret that no longer parses through, with no secret value', async () => {
      // The real SFTP descriptor (through the real catalog) parses before contacting any server,
      // so no network is involved.
      providers.descriptor.mockImplementation((provider: never) =>
        new FileStorageCatalogProvidersService().descriptor(provider),
      );
      findByIdService.main.mockResolvedValue(
        persisted({
          secret: Crypt.encryptWithAuroraPublicKey(
            JSON.stringify({
              host: 'sftp.acme.example',
              hostKeyFingerprint: 'LEAKY-FINGERPRINT-VALUE',
              credential: { type: 'PASSWORD', username: 'u', password: 'TOP-SECRET-PASSWORD' },
            }),
          ),
        }),
      );

      const failure = (await service
        .write(ID, request('a.pdf'))
        .catch((e: unknown) => e)) as FileStorageError;

      expect(failure).toBeInstanceOf(FileStorageError);
      expect(failure.code).toBe(FILE_STORAGE_ERROR_CODE.INVALID_SECRET);
      expect(failure.message).toContain('hostKeyFingerprint');
      const text = JSON.stringify([failure.message, failure.cause]);
      expect(text).not.toContain('LEAKY-FINGERPRINT-VALUE');
      expect(text).not.toContain('TOP-SECRET-PASSWORD');
    });

    it('never touches the status: a failed write is not a connection test', async () => {
      write.mockRejectedValue(
        new FileStorageError(FILE_STORAGE_ERROR_CODE.CONNECTION_FAILED, 'unreachable'),
      );

      await expect(service.write(ID, request('a.pdf'))).rejects.toMatchObject({
        code: FILE_STORAGE_ERROR_CODE.CONNECTION_FAILED,
      });
      expect(connectionTest.main).not.toHaveBeenCalled();
    });
  });

  describe('testConnection', () => {
    it('delegates to the connection-test service, the one that records the status', async () => {
      connectionTest.main.mockResolvedValue({ success: false, errorCode: 'HOST_KEY_MISMATCH' });

      const result = await service.testConnection(ID);

      expect(result).toEqual({ success: false, errorCode: 'HOST_KEY_MISMATCH' });
      expect(connectionTest.main).toHaveBeenCalledWith(ID);
    });
  });
});
