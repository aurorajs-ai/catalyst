import { ToolsKeyValue, ToolsKeyValueTypeEnum } from '@api/graphql.js';
import {
  ToolsFindKeyValueByIdService,
  ToolsUpdateKeyValueByIdService,
} from '@app/tools/key-value/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsUpdateKeyValueByIdHandler } from './tools-update-key-value-by-id.handler.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const KV_ID = '00000000-0000-4000-a000-000000000001';

const buildFakeKeyValue = (overrides: Partial<ToolsKeyValue> = {}): ToolsKeyValue => ({
  id: KV_ID,
  rowId: 1,
  key: 'app.my.secret',
  type: ToolsKeyValueTypeEnum.STRING,
  value: 'old-value',
  isCached: false,
  isActive: true,
  description: null,
  createdAt: null,
  updatedAt: null,
  deletedAt: null,
  ...overrides,
});

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('ToolsUpdateKeyValueByIdHandler — SECRET type edge case', () => {
  let handler: ToolsUpdateKeyValueByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let configService: { serializeValueByType: Mock; invalidateCache: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn() };
    configService = { serializeValueByType: vi.fn(), invalidateCache: vi.fn() };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsUpdateKeyValueByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsUpdateKeyValueByIdService, useValue: updateByIdService },
        { provide: ToolsFindKeyValueByIdService, useValue: findByIdService },
        { provide: ToolsKeyValueConfigService, useValue: configService },
      ],
    }).compile();

    handler = module.get(ToolsUpdateKeyValueByIdHandler);
  });

  it('encrypts value via configService when type changes to SECRET in the update payload', async () => {
    // GOTCHA (catalyst-backend-testing): @ApplySchema/@Format fire in TestingModule.
    // The handler uses @ApplySchema({ schema: ToolsKeyValueFieldSchema, operation: 'update' }).
    // The schema marks `value` as text (nullable) — no bcrypt, no masking. Safe to assert exact values.

    const existingRecord = buildFakeKeyValue({
      type: ToolsKeyValueTypeEnum.STRING,
      value: 'old-plain',
    });
    const updatedRecord = buildFakeKeyValue({
      type: ToolsKeyValueTypeEnum.SECRET,
      value: 'encrypted-ciphertext',
    });

    findByIdService.main
      .mockResolvedValueOnce(existingRecord) // first call: existence check
      .mockResolvedValueOnce(updatedRecord); // second call: return updated

    configService.serializeValueByType.mockReturnValue('encrypted-ciphertext');

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    const result = await handler.main(
      {
        id: KV_ID,
        type: ToolsKeyValueTypeEnum.SECRET,
        value: 'plaintext-secret',
      },
      undefined,
      handlerMeta,
    );

    // The handler must have called configService.serializeValueByType with the incoming value
    // and the incoming type (SECRET) so the value is encrypted before persistence.
    expect(configService.serializeValueByType).toHaveBeenCalledWith(
      'plaintext-secret',
      ToolsKeyValueTypeEnum.SECRET,
    );

    // The updateByIdService must receive the encrypted value, not the plaintext.
    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'encrypted-ciphertext' }),
      undefined,
      handlerMeta,
    );

    expect(result).toEqual(updatedRecord);
  });

  it('does not call serializeValueByType when type is not SECRET (non-secret update is untouched)', async () => {
    const existingRecord = buildFakeKeyValue({
      type: ToolsKeyValueTypeEnum.NUMBER,
      value: '42',
    });
    const updatedRecord = buildFakeKeyValue({
      type: ToolsKeyValueTypeEnum.NUMBER,
      value: '99',
    });

    findByIdService.main.mockResolvedValueOnce(existingRecord).mockResolvedValueOnce(updatedRecord);

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    await handler.main(
      {
        id: KV_ID,
        type: ToolsKeyValueTypeEnum.NUMBER,
        value: '99',
      },
      undefined,
      handlerMeta,
    );

    // Non-SECRET updates pass through without serialize — value goes straight to diff/service.
    expect(configService.serializeValueByType).not.toHaveBeenCalled();
  });

  it('still encrypts even when only value changes (type already SECRET in existing record)', async () => {
    // Edge case: existing record is already SECRET, user updates only the value.
    const existingRecord = buildFakeKeyValue({
      type: ToolsKeyValueTypeEnum.SECRET,
      value: 'old-cipher',
    });
    const updatedRecord = buildFakeKeyValue({
      type: ToolsKeyValueTypeEnum.SECRET,
      value: 'new-cipher',
    });

    findByIdService.main.mockResolvedValueOnce(existingRecord).mockResolvedValueOnce(updatedRecord);

    configService.serializeValueByType.mockReturnValue('new-cipher');

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    await handler.main(
      {
        id: KV_ID,
        value: 'new-plaintext',
      },
      undefined,
      handlerMeta,
    );

    // When the EFFECTIVE type (from existing record if payload doesn't change it) is SECRET,
    // serializeValueByType must be called.
    expect(configService.serializeValueByType).toHaveBeenCalledWith(
      'new-plaintext',
      ToolsKeyValueTypeEnum.SECRET,
    );
  });

  // ─── Cache invalidation (T-207) ───────────────────────────────────────────

  describe('cache invalidation', () => {
    it('invalidates the cache entry for the OLD key after a successful update', async () => {
      const existingRecord = buildFakeKeyValue({
        key: 'app.feature.enabled',
        type: ToolsKeyValueTypeEnum.BOOLEAN,
        value: 'true',
        isCached: true,
      });
      const updatedRecord = buildFakeKeyValue({
        key: 'app.feature.enabled',
        type: ToolsKeyValueTypeEnum.BOOLEAN,
        value: 'false',
        isCached: true,
      });

      findByIdService.main
        .mockResolvedValueOnce(existingRecord)
        .mockResolvedValueOnce(updatedRecord);

      const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

      await handler.main({ id: KV_ID, value: 'false' }, undefined, handlerMeta);

      expect(configService.invalidateCache).toHaveBeenCalledWith('app.feature.enabled');
    });

    it('invalidates the PREVIOUS key entry when the payload renames the key', async () => {
      const existingRecord = buildFakeKeyValue({
        key: 'app.old.key',
        type: ToolsKeyValueTypeEnum.STRING,
        value: 'old-value',
        isCached: true,
      });
      const updatedRecord = buildFakeKeyValue({
        key: 'app.new.key',
        type: ToolsKeyValueTypeEnum.STRING,
        value: 'old-value',
        isCached: true,
      });

      findByIdService.main
        .mockResolvedValueOnce(existingRecord)
        .mockResolvedValueOnce(updatedRecord);

      const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

      await handler.main({ id: KV_ID, key: 'app.new.key' }, undefined, handlerMeta);

      expect(configService.invalidateCache).toHaveBeenCalledWith('app.old.key');
    });

    it('does not invalidate the cache when the record is not found', async () => {
      findByIdService.main.mockResolvedValue(null);

      await expect(
        handler.main({ id: 'nonexistent-id', value: 'x' }, undefined, undefined),
      ).rejects.toThrow();

      expect(configService.invalidateCache).not.toHaveBeenCalled();
    });
  });

  // ─── Sentinel: non-tautological test ─────────────────────────────────────

  it('sentinel: throws NotFoundException when record does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id: 'nonexistent-id', value: 'something' }, undefined, undefined),
    ).rejects.toThrow();
  });
});
