// Wiring of the secret rule into the create and update handlers. Decorators run FOR REAL (enum,
// readOnly and encryption of @ApplySchema); the descriptor is a fake whose parser rejects "MALFORMED".
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ToolsCreateFileStorageService } from '@app/tools/file-storage/application/create/tools-create-file-storage.service.js';
import { ToolsFindFileStorageByIdService } from '@app/tools/file-storage/application/find/tools-find-file-storage-by-id.service.js';
import { ToolsUpdateFileStorageByIdService } from '@app/tools/file-storage/application/update/tools-update-file-storage-by-id.service.js';
import {
  FILE_STORAGE_ERROR_CODE,
  FileStorageCatalogProviders,
  FileStorageError,
} from '@aurora/modules/file-storage/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { ToolsCreateFileStorageHandler } from './create/tools-create-file-storage.handler.js';
import { ToolsUpdateFileStorageByIdHandler } from './update/tools-update-file-storage-by-id.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;
const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const VALID = '{"host":"sftp.acme.example"}';
const MALFORMED = '{"MALFORMED":"SUPER-SECRET-VALUE"}';

describe('tools/file-storage create and update handlers', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-file-storage-write-handlers-keys-'));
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

  let create: ToolsCreateFileStorageHandler;
  let update: ToolsUpdateFileStorageByIdHandler;
  const createService = { main: vi.fn() };
  const updateService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const parse = vi.fn();
  const providers = { descriptor: vi.fn() };

  const persisted = () => ({
    id: ID,
    name: 'Archive',
    provider: 'SFTP',
    secret: Crypt.encryptWithAuroraPublicKey(VALID),
    status: 'VERIFIED',
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    parse.mockImplementation((secret: string) => {
      if (secret.includes('MALFORMED')) {
        throw new FileStorageError(FILE_STORAGE_ERROR_CODE.INVALID_SECRET, 'port is invalid');
      }
    });
    providers.descriptor.mockReturnValue({ parse, template: '{}' });
    findByIdService.main.mockResolvedValue(persisted());

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateFileStorageHandler,
        ToolsUpdateFileStorageByIdHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: ToolsCreateFileStorageService, useValue: createService },
        { provide: ToolsUpdateFileStorageByIdService, useValue: updateService },
        { provide: ToolsFindFileStorageByIdService, useValue: findByIdService },
        { provide: FileStorageCatalogProviders, useValue: providers },
      ],
    }).compile();

    create = moduleRef.get(ToolsCreateFileStorageHandler);
    update = moduleRef.get(ToolsUpdateFileStorageByIdHandler);
  });

  describe('create', () => {
    it('stores the secret encrypted and the status CONFIGURED', async () => {
      await create.main(
        { id: ID, name: 'Archive', provider: 'SFTP', secret: VALID } as never,
        handlerMeta,
      );

      const written = createService.main.mock.calls[0]![0] as Record<string, string>;
      expect(written.status).toBe('CONFIGURED');
      expect(written.secret).not.toBe(VALID);
      expect(Crypt.decryptWithAuroraPrivateKey(written.secret)).toBe(VALID);
    });

    it('rejects a malformed secret and writes nothing', async () => {
      const failure = await create
        .main({ id: ID, name: 'A', provider: 'SFTP', secret: MALFORMED } as never, handlerMeta)
        .catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(BadRequestException);
      expect(JSON.stringify((failure as BadRequestException).getResponse())).not.toContain(
        'SUPER-SECRET-VALUE',
      );
      expect(createService.main).not.toHaveBeenCalled();
    });

    it('rejects a client payload that carries a status', async () => {
      const failure = await create
        .main(
          { id: ID, name: 'A', provider: 'SFTP', secret: VALID, status: 'VERIFIED' } as never,
          handlerMeta,
        )
        .catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(BadRequestException);
      expect(JSON.stringify((failure as BadRequestException).getResponse())).toContain(
        'status: property is readonly',
      );
      expect(createService.main).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('leaves the stored secret and status alone when the name changes and no secret is sent', async () => {
      await update.main({ id: ID, name: 'Renamed' } as never, undefined, handlerMeta);

      expect(updateService.main).toHaveBeenCalledWith(
        { id: ID, name: 'Renamed' },
        undefined,
        handlerMeta,
      );
      expect(parse).not.toHaveBeenCalled();
    });

    it('sets CONFIGURED when a new valid secret arrives', async () => {
      await update.main({ id: ID, secret: VALID } as never, undefined, handlerMeta);

      const written = updateService.main.mock.calls[0]![0] as Record<string, string>;
      expect(written.status).toBe('CONFIGURED');
      expect(Crypt.decryptWithAuroraPrivateKey(written.secret)).toBe(VALID);
    });

    it('rejects a malformed secret and writes nothing', async () => {
      await expect(
        update.main({ id: ID, secret: MALFORMED } as never, undefined, handlerMeta),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(updateService.main).not.toHaveBeenCalled();
    });
  });
});
