import { ToolsKeyValue, ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsFindKeyValueByIdService } from '@app/tools/key-value/application/find/tools-find-key-value-by-id.service.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsDeleteKeyValueByIdHandler } from './tools-delete-key-value-by-id.handler.js';
import { ToolsDeleteKeyValueByIdService } from './tools-delete-key-value-by-id.service.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const KV_ID = '00000000-0000-4000-a000-000000000002';

const buildFakeKeyValue = (overrides: Partial<ToolsKeyValue> = {}): ToolsKeyValue => ({
  id: KV_ID,
  rowId: 1,
  key: 'app.feature.enabled',
  type: ToolsKeyValueTypeEnum.BOOLEAN,
  value: 'true',
  isCached: true,
  isActive: true,
  description: null,
  createdAt: null,
  updatedAt: null,
  deletedAt: null,
  ...overrides,
});

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('ToolsDeleteKeyValueByIdHandler — cache invalidation (T-207)', () => {
  let handler: ToolsDeleteKeyValueByIdHandler;
  let deleteByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let configService: { invalidateCache: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    deleteByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn() };
    configService = { invalidateCache: vi.fn() };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsDeleteKeyValueByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsDeleteKeyValueByIdService, useValue: deleteByIdService },
        { provide: ToolsFindKeyValueByIdService, useValue: findByIdService },
        { provide: ToolsKeyValueConfigService, useValue: configService },
      ],
    }).compile();

    handler = module.get(ToolsDeleteKeyValueByIdHandler);
  });

  it('rejects a secret-column aggregation in the constraint before reading or deleting anything', async () => {
    const aggregation = { fields: [{ fn: 'max', field: 'value', as: 'x' }], groupBy: ['key'] };

    await expect(handler.main(KV_ID, { aggregation } as never)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(findByIdService.main).not.toHaveBeenCalled();
    expect(deleteByIdService.main).not.toHaveBeenCalled();
    expect(configService.invalidateCache).not.toHaveBeenCalled();
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  it('invalidates the cache entry for the deleted key after a successful delete', async () => {
    const existingRecord = buildFakeKeyValue({ key: 'app.feature.enabled' });
    findByIdService.main.mockResolvedValue(existingRecord);

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    await handler.main(KV_ID, undefined, handlerMeta);

    expect(deleteByIdService.main).toHaveBeenCalledWith(KV_ID, undefined, handlerMeta);
    expect(configService.invalidateCache).toHaveBeenCalledWith('app.feature.enabled');
  });

  it('returns a SECRET row with a null value so the ciphertext never reaches the client', async () => {
    findByIdService.main.mockResolvedValue(
      buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, value: 'cipher' }),
    );

    const result = await handler.main(KV_ID, undefined, undefined);

    expect(result.value).toBeNull();
    expect(configService.invalidateCache).toHaveBeenCalledWith('app.feature.enabled');
  });

  it('sentinel: throws NotFoundException and does NOT invalidate the cache when the record does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main('nonexistent-id', undefined, undefined)).rejects.toThrow();

    expect(deleteByIdService.main).not.toHaveBeenCalled();
    expect(configService.invalidateCache).not.toHaveBeenCalled();
  });
});
