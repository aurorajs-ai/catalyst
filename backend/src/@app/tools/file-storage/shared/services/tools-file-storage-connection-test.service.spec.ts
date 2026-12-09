// The single connection-test service: reads the PERSISTED row, decrypts its secret, asks the
// descriptor to test and records the outcome. Encryption runs for real; the descriptor and the
// persistence services are fakes.
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ToolsFindFileStorageByIdService } from '@app/tools/file-storage/application/find/tools-find-file-storage-by-id.service.js';
import { ToolsUpdateFileStorageByIdService } from '@app/tools/file-storage/application/update/tools-update-file-storage-by-id.service.js';
import { FileStorageCatalogProviders } from '@aurora/modules/file-storage/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsFileStorageConnectionTestService } from './tools-file-storage-connection-test.service.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;
const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const SECRET = '{"host":"sftp.acme.example","credential":{"password":"TOP-SECRET-PASSWORD"}}';

describe('ToolsFileStorageConnectionTestService', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-file-storage-connection-test-keys-'));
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

  let service: ToolsFileStorageConnectionTestService;
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const testConnection = vi.fn();
  const providers = { descriptor: vi.fn() };

  const persisted = (overrides: Record<string, unknown> = {}) => ({
    id: ID,
    name: 'Archive',
    provider: 'SFTP',
    secret: Crypt.encryptWithAuroraPublicKey(SECRET),
    status: 'CONFIGURED',
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    testConnection.mockResolvedValue({ success: true });
    providers.descriptor.mockReturnValue({ testConnection });
    findByIdService.main.mockResolvedValue(persisted());

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsFileStorageConnectionTestService,
        { provide: ToolsFindFileStorageByIdService, useValue: findByIdService },
        { provide: ToolsUpdateFileStorageByIdService, useValue: updateByIdService },
        { provide: FileStorageCatalogProviders, useValue: providers },
      ],
    }).compile();

    service = moduleRef.get(ToolsFileStorageConnectionTestService);
  });

  it('rejects an unknown file storage without testing or writing', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(service.main(ID, undefined, handlerMeta)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(testConnection).not.toHaveBeenCalled();
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('tests with the DECRYPTED secret and records VERIFIED', async () => {
    const result = await service.main(ID, undefined, handlerMeta);

    expect(result).toEqual({ success: true });
    expect(providers.descriptor).toHaveBeenCalledWith('SFTP');
    expect(testConnection).toHaveBeenCalledWith(SECRET);
    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: ID, status: 'VERIFIED' },
      undefined,
      handlerMeta,
    );
  });

  it('records CONNECTION_ERROR and answers the code when the test fails', async () => {
    testConnection.mockResolvedValue({ success: false, errorCode: 'HOST_KEY_MISMATCH' });

    const result = await service.main(ID, undefined, handlerMeta);

    expect(result).toEqual({ success: false, errorCode: 'HOST_KEY_MISMATCH' });
    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: ID, status: 'CONNECTION_ERROR' },
      undefined,
      handlerMeta,
    );
  });

  it('moves a failing file storage back to VERIFIED when the test succeeds', async () => {
    findByIdService.main.mockResolvedValue(persisted({ status: 'CONNECTION_ERROR' }));

    await service.main(ID, undefined, handlerMeta);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: ID, status: 'VERIFIED' },
      undefined,
      handlerMeta,
    );
  });

  it('writes only the delta: nothing when the status does not change', async () => {
    findByIdService.main.mockResolvedValue(persisted({ status: 'VERIFIED' }));

    const result = await service.main(ID, undefined, handlerMeta);

    expect(result).toEqual({ success: true });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('records a secret this server cannot decrypt as CONNECTION_ERROR / INVALID_CREDENTIALS and never calls the provider', async () => {
    findByIdService.main.mockResolvedValue(persisted({ secret: 'NOT-A-CIPHERTEXT' }));

    const result = await service.main(ID, undefined, handlerMeta);

    expect(result).toEqual({ success: false, errorCode: 'INVALID_CREDENTIALS' });
    expect(providers.descriptor).not.toHaveBeenCalled();
    expect(testConnection).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: ID, status: 'CONNECTION_ERROR' },
      undefined,
      handlerMeta,
    );
  });

  it('lets an unexpected provider error surface and leaves the status alone', async () => {
    testConnection.mockRejectedValue(new TypeError('bug'));

    await expect(service.main(ID, undefined, handlerMeta)).rejects.toThrow(TypeError);
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('carries no secret, plain or encrypted, in its result or in what it records', async () => {
    const row = persisted({ status: 'VERIFIED' });
    findByIdService.main.mockResolvedValue(row);
    testConnection.mockResolvedValue({ success: false, errorCode: 'INVALID_CREDENTIALS' });

    const result = await service.main(ID, undefined, handlerMeta);

    // The provider received the plaintext (proves it was decrypted), yet nothing the service
    // returns or writes may carry it, nor the stored ciphertext.
    expect(testConnection).toHaveBeenCalledWith(SECRET);
    expect(result).toEqual({ success: false, errorCode: 'INVALID_CREDENTIALS' });
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    const [payload] = updateByIdService.main.mock.calls[0]!;
    expect(payload).toEqual({ id: ID, status: 'CONNECTION_ERROR' });
    const out = JSON.stringify([result, updateByIdService.main.mock.calls]);
    expect(out).not.toContain('TOP-SECRET-PASSWORD');
    expect(out).not.toContain(row.secret);
  });
});
