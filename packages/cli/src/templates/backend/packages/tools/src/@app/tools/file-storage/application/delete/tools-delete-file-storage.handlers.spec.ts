// Both delete handlers translate a foreign-key violation (SQLSTATE 23503, surfaced by Drizzle in
// `DrizzleQueryError.cause`) into the translated "file storage in use" conflict; every other
// failure passes through unchanged. Decorators run for real (@Format masks the secret).
import { ToolsFindFileStorageByIdService } from '@app/tools/file-storage/application/find/tools-find-file-storage-by-id.service.js';
import { ToolsGetFileStoragesService } from '@app/tools/file-storage/application/get/tools-get-file-storages.service.js';
import { ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { DrizzleQueryError } from 'drizzle-orm/errors';

import { ToolsDeleteFileStorageByIdHandler } from './tools-delete-file-storage-by-id.handler.js';
import { ToolsDeleteFileStorageByIdService } from './tools-delete-file-storage-by-id.service.js';
import { ToolsDeleteFileStoragesHandler } from './tools-delete-file-storages.handler.js';
import { ToolsDeleteFileStoragesService } from './tools-delete-file-storages.service.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;
const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const fileStorage = { id: ID, name: 'Archive', provider: 'SFTP' };

// The driver's detail names the referencing table; it must never reach the client.
const foreignKeyViolation = () =>
  new DrizzleQueryError('delete from "tools_file_storage" where ...', [], {
    code: '23503',
    detail:
      'Key (id)=(f47a) is still referenced from table "business_partner_portal_legal_entity".',
  } as unknown as Error);

describe('tools/file-storage delete handlers', () => {
  const deleteByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const deleteService = { main: vi.fn() };
  const getService = { main: vi.fn() };

  let byId: ToolsDeleteFileStorageByIdHandler;
  let bulk: ToolsDeleteFileStoragesHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue(fileStorage);
    getService.main.mockResolvedValue([fileStorage]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsDeleteFileStorageByIdHandler,
        ToolsDeleteFileStoragesHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: ToolsDeleteFileStorageByIdService, useValue: deleteByIdService },
        { provide: ToolsFindFileStorageByIdService, useValue: findByIdService },
        { provide: ToolsDeleteFileStoragesService, useValue: deleteService },
        { provide: ToolsGetFileStoragesService, useValue: getService },
      ],
    }).compile();

    byId = moduleRef.get(ToolsDeleteFileStorageByIdHandler);
    bulk = moduleRef.get(ToolsDeleteFileStoragesHandler);
  });

  describe('delete by id', () => {
    it('deletes an unreferenced file storage and returns it', async () => {
      deleteByIdService.main.mockResolvedValue(undefined);

      const result = await byId.main(ID, undefined, handlerMeta);

      expect(result).toMatchObject({ id: ID });
    });

    it('turns a 23503 violation into the translated 409 without naming the consumer', async () => {
      deleteByIdService.main.mockRejectedValue(foreignKeyViolation());

      const failure = await byId.main(ID, undefined, handlerMeta).catch((e: unknown) => e);

      expect(failure).toBeInstanceOf(ConflictException);
      const body = (failure as ConflictException).getResponse();
      expect(body).toMatchObject({ statusCode: 409, translation: 'tools.error.fileStorageInUse' });
      expect(JSON.stringify(body)).not.toContain('business_partner_portal');
    });

    it('lets any other error through unchanged', async () => {
      const other = new Error('connection lost');
      deleteByIdService.main.mockRejectedValue(other);

      await expect(byId.main(ID, undefined, handlerMeta)).rejects.toBe(other);
    });
  });

  describe('bulk delete', () => {
    it('turns a 23503 violation into the translated 409', async () => {
      deleteService.main.mockRejectedValue(foreignKeyViolation());

      const failure = await bulk.main({}, undefined, handlerMeta).catch((e: unknown) => e);

      expect(failure).toBeInstanceOf(ConflictException);
      expect((failure as ConflictException).getResponse()).toMatchObject({
        translation: 'tools.error.fileStorageInUse',
      });
    });

    it('lets any other error through unchanged', async () => {
      const other = new Error('connection lost');
      deleteService.main.mockRejectedValue(other);

      await expect(bulk.main({}, undefined, handlerMeta)).rejects.toBe(other);
    });
  });
});
