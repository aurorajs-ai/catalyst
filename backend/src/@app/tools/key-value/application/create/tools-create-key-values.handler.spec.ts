import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsCreateKeyValuesService } from '@app/tools/key-value/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsCreateKeyValuesHandler } from './tools-create-key-values.handler.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const KV_ID_1 = '00000000-0000-4000-a000-000000000001';
const KV_ID_2 = '00000000-0000-4000-a000-000000000002';
const KV_ID_3 = '00000000-0000-4000-a000-000000000003';

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('ToolsCreateKeyValuesHandler — SECRET encryption on batch create', () => {
  let handler: ToolsCreateKeyValuesHandler;
  let createService: { main: Mock };
  let configService: { serializeValueByType: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    configService = { serializeValueByType: vi.fn() };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsCreateKeyValuesHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsCreateKeyValuesService, useValue: createService },
        { provide: ToolsKeyValueConfigService, useValue: configService },
      ],
    }).compile();

    handler = module.get(ToolsCreateKeyValuesHandler);
  });

  it('encrypts ONLY the SECRET items in a mixed-type batch', async () => {
    // GOTCHA (catalyst-backend-testing): @ApplySchema + @EmitEvent fire in TestingModule.
    // Batch handler returns boolean, no @Format masking concern.
    configService.serializeValueByType.mockReturnValue('encrypted-ciphertext');

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    await handler.main(
      [
        {
          id: KV_ID_1,
          key: 'app.secret.key',
          type: ToolsKeyValueTypeEnum.SECRET,
          value: 'plaintext-secret',
          isCached: false,
          isActive: true,
        },
        {
          id: KV_ID_2,
          key: 'app.flag',
          type: ToolsKeyValueTypeEnum.BOOLEAN,
          value: 'true',
          isCached: false,
          isActive: true,
        },
        {
          id: KV_ID_3,
          key: 'app.another.secret',
          type: ToolsKeyValueTypeEnum.SECRET,
          value: 'another-plaintext',
          isCached: false,
          isActive: true,
        },
      ],
      handlerMeta,
    );

    // serializeValueByType called once per SECRET item.
    expect(configService.serializeValueByType).toHaveBeenCalledTimes(2);
    expect(configService.serializeValueByType).toHaveBeenCalledWith(
      'plaintext-secret',
      ToolsKeyValueTypeEnum.SECRET,
    );
    expect(configService.serializeValueByType).toHaveBeenCalledWith(
      'another-plaintext',
      ToolsKeyValueTypeEnum.SECRET,
    );

    // createService receives the batch with both SECRET values encrypted.
    expect(createService.main).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ id: KV_ID_1, value: 'encrypted-ciphertext' }),
        expect.objectContaining({ id: KV_ID_2, value: 'true' }), // BOOLEAN unchanged
        expect.objectContaining({ id: KV_ID_3, value: 'encrypted-ciphertext' }),
      ]),
      handlerMeta,
    );
  });

  it('does NOT call serializeValueByType when no SECRET items in the batch', async () => {
    await handler.main(
      [
        {
          id: KV_ID_1,
          key: 'app.number',
          type: ToolsKeyValueTypeEnum.NUMBER,
          value: '42',
          isCached: false,
          isActive: true,
        },
      ],
      undefined,
    );

    expect(configService.serializeValueByType).not.toHaveBeenCalled();
  });

  it('skips SECRET items with null value (no encrypt on null)', async () => {
    await handler.main(
      [
        {
          id: KV_ID_1,
          key: 'app.secret.empty',
          type: ToolsKeyValueTypeEnum.SECRET,
          value: null,
          isCached: false,
          isActive: true,
        },
      ],
      undefined,
    );

    expect(configService.serializeValueByType).not.toHaveBeenCalled();
  });

  // ─── Sentinel ─────────────────────────────────────────────────────────────

  it('sentinel: returns true and calls createService once for non-empty batch', async () => {
    const result = await handler.main(
      [
        {
          id: KV_ID_1,
          key: 'app.flag',
          type: ToolsKeyValueTypeEnum.STRING,
          value: 'hello',
          isCached: false,
          isActive: true,
        },
      ],
      undefined,
    );

    expect(createService.main).toHaveBeenCalledTimes(1);
    expect(result).toBe(true);
  });
});
