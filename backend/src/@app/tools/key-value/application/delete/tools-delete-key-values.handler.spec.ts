import { ToolsKeyValue, ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsGetKeyValuesService } from '@app/tools/key-value/application/get/tools-get-key-values.service.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsDeleteKeyValuesHandler } from './tools-delete-key-values.handler.js';
import { ToolsDeleteKeyValuesService } from './tools-delete-key-values.service.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const buildFakeKeyValue = (overrides: Partial<ToolsKeyValue> = {}): ToolsKeyValue => ({
  id: '00000000-0000-4000-a000-000000000003',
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

describe('ToolsDeleteKeyValuesHandler — cache invalidation (T-207)', () => {
  let handler: ToolsDeleteKeyValuesHandler;
  let deleteService: { main: Mock };
  let getService: { main: Mock };
  let configService: { invalidateCache: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    deleteService = { main: vi.fn().mockResolvedValue(undefined) };
    getService = { main: vi.fn() };
    configService = { invalidateCache: vi.fn() };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsDeleteKeyValuesHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsDeleteKeyValuesService, useValue: deleteService },
        { provide: ToolsGetKeyValuesService, useValue: getService },
        { provide: ToolsKeyValueConfigService, useValue: configService },
      ],
    }).compile();

    handler = module.get(ToolsDeleteKeyValuesHandler);
  });

  it('rejects a secret-column aggregation in the queryStatement or the constraint before reading or deleting anything', async () => {
    const aggregation = { fields: [{ fn: 'max', field: 'value', as: 'x' }], groupBy: ['key'] };

    await expect(handler.main({ aggregation } as never)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(handler.main(undefined, { aggregation } as never)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(getService.main).not.toHaveBeenCalled();
    expect(deleteService.main).not.toHaveBeenCalled();
    expect(configService.invalidateCache).not.toHaveBeenCalled();
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  it('invalidates the cache entry for every deleted key', async () => {
    const keyValues = [
      buildFakeKeyValue({ id: 'kv-1', key: 'app.one' }),
      buildFakeKeyValue({ id: 'kv-2', key: 'app.two' }),
    ];
    getService.main.mockResolvedValue(keyValues);

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    await handler.main(undefined, undefined, handlerMeta);

    expect(deleteService.main).toHaveBeenCalledWith(undefined, undefined, handlerMeta);
    expect(configService.invalidateCache).toHaveBeenCalledWith('app.one');
    expect(configService.invalidateCache).toHaveBeenCalledWith('app.two');
    expect(configService.invalidateCache).toHaveBeenCalledTimes(2);
  });

  it('returns SECRET rows with a null value and leaves the others untouched', async () => {
    getService.main.mockResolvedValue([
      buildFakeKeyValue({
        id: 'kv-1',
        key: 'app.one',
        type: ToolsKeyValueTypeEnum.SECRET,
        value: 'cipher',
      }),
      buildFakeKeyValue({ id: 'kv-2', key: 'app.two', value: 'true' }),
    ]);

    const result = await handler.main(undefined, undefined, undefined);

    expect(result.map((r) => r.value)).toEqual([null, 'true']);
  });

  it('sentinel: invalidates nothing when no record matches the query', async () => {
    getService.main.mockResolvedValue([]);

    await handler.main(undefined, undefined, undefined);

    expect(configService.invalidateCache).not.toHaveBeenCalled();
  });
});
