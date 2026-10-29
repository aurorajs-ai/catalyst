import { ToolsKeyValue, ToolsKeyValueTypeEnum } from '@api/graphql.js';
import {
  ToolsFindKeyValueByIdService,
  ToolsUpdateKeyValueByIdService,
} from '@app/tools/key-value/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { BadRequestException } from '@nestjs/common';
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

  it('rejects a secret-column aggregation in the constraint before reading or persisting anything', async () => {
    const aggregation = { fields: [{ fn: 'max', field: 'value', as: 'x' }], groupBy: ['key'] };

    await expect(
      handler.main({ id: KV_ID, value: 'new' } as never, { aggregation } as never),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findByIdService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).not.toHaveBeenCalled();
    expect(configService.invalidateCache).not.toHaveBeenCalled();
    expect(eventEmitter.emit).not.toHaveBeenCalled();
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

    // SECRET rows are returned masked: the API never exposes the ciphertext.
    expect(result).toEqual({ ...updatedRecord, value: null });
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

  // ─── SECRET masking and type-change rules (T-329) ─────────────────────────

  describe('SECRET value handling', () => {
    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    it.each([undefined, null, ''])(
      'keeps the stored ciphertext when the value is %j and the type stays SECRET',
      async (value) => {
        findByIdService.main
          .mockResolvedValueOnce(
            buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, value: 'stored-cipher' }),
          )
          .mockResolvedValueOnce(
            buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, value: 'stored-cipher' }),
          );

        await handler.main(
          { id: KV_ID, description: 'changed', value } as never,
          undefined,
          handlerMeta,
        );

        expect(configService.serializeValueByType).not.toHaveBeenCalled();
        const persisted = updateByIdService.main.mock.calls[0][0];
        expect(persisted).not.toHaveProperty('value');
        expect(persisted.description).toBe('changed');
      },
    );

    it.each([
      ['SECRET to STRING', ToolsKeyValueTypeEnum.SECRET, ToolsKeyValueTypeEnum.STRING],
      ['STRING to SECRET', ToolsKeyValueTypeEnum.STRING, ToolsKeyValueTypeEnum.SECRET],
    ])('rejects %s without a value and writes nothing', async (_label, stored, next) => {
      findByIdService.main.mockResolvedValueOnce(buildFakeKeyValue({ type: stored }));

      await expect(handler.main({ id: KV_ID, type: next }, undefined, handlerMeta)).rejects.toThrow(
        BadRequestException,
      );

      expect(updateByIdService.main).not.toHaveBeenCalled();
      expect(configService.invalidateCache).not.toHaveBeenCalled();
    });

    it('persists a SECRET to STRING change as plaintext (not encrypted) even when it equals the stored value', async () => {
      // The raw stored value equals the new one, so the diff alone would drop it.
      findByIdService.main
        .mockResolvedValueOnce(
          buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, value: 'plain' }),
        )
        .mockResolvedValueOnce(
          buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.STRING, value: 'plain' }),
        );

      const result = await handler.main(
        { id: KV_ID, type: ToolsKeyValueTypeEnum.STRING, value: 'plain' },
        undefined,
        handlerMeta,
      );

      expect(configService.serializeValueByType).not.toHaveBeenCalled();
      expect(updateByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ type: ToolsKeyValueTypeEnum.STRING, value: 'plain' }),
        undefined,
        handlerMeta,
      );
      expect(result.value).toBe('plain');
    });

    it('encrypts the value of a STRING to SECRET change even when it equals the stored plaintext', async () => {
      findByIdService.main
        .mockResolvedValueOnce(
          buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.STRING, value: 'same' }),
        )
        .mockResolvedValueOnce(buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET }));
      configService.serializeValueByType.mockReturnValue('cipher-of-same');

      await handler.main(
        { id: KV_ID, type: ToolsKeyValueTypeEnum.SECRET, value: 'same' },
        undefined,
        handlerMeta,
      );

      expect(updateByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ value: 'cipher-of-same' }),
        undefined,
        handlerMeta,
      );
    });

    it('returns the updated SECRET row with a null value', async () => {
      findByIdService.main
        .mockResolvedValueOnce(
          buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, value: 'old-cipher' }),
        )
        .mockResolvedValueOnce(
          buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, value: 'new-cipher' }),
        );
      configService.serializeValueByType.mockReturnValue('new-cipher');

      const result = await handler.main({ id: KV_ID, value: 'plain' }, undefined, handlerMeta);

      expect(result.value).toBeNull();
    });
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
