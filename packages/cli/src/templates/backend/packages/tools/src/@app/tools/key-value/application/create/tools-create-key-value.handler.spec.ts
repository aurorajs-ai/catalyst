import { ToolsKeyValue, ToolsKeyValueTypeEnum } from '@api/graphql.js';
import {
  ToolsCreateKeyValueService,
  ToolsFindKeyValueByIdService,
} from '@app/tools/key-value/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsCreateKeyValueHandler } from './tools-create-key-value.handler.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const KV_ID = '00000000-0000-4000-a000-000000000001';

const buildFakeKeyValue = (overrides: Partial<ToolsKeyValue> = {}): ToolsKeyValue => ({
  id: KV_ID,
  rowId: 1,
  key: 'app.my.secret',
  type: ToolsKeyValueTypeEnum.STRING,
  value: 'some-value',
  isCached: false,
  isActive: true,
  description: null,
  createdAt: null,
  updatedAt: null,
  deletedAt: null,
  ...overrides,
});

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('ToolsCreateKeyValueHandler — SECRET encryption on create', () => {
  let handler: ToolsCreateKeyValueHandler;
  let createService: { main: Mock };
  let findByIdService: { main: Mock };
  let configService: { serializeValueByType: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn() };
    configService = { serializeValueByType: vi.fn() };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsCreateKeyValueHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsCreateKeyValueService, useValue: createService },
        { provide: ToolsFindKeyValueByIdService, useValue: findByIdService },
        { provide: ToolsKeyValueConfigService, useValue: configService },
      ],
    }).compile();

    handler = module.get(ToolsCreateKeyValueHandler);
  });

  it('encrypts value via configService when type is SECRET on create', async () => {
    // GOTCHA (catalyst-backend-testing): @ApplySchema + @EmitEvent fire in TestingModule.
    // id must be a valid UUID v4; value is plain text (no bcrypt), safe to assert exact values.
    configService.serializeValueByType.mockReturnValue('encrypted-ciphertext');
    findByIdService.main.mockResolvedValue(
      buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, value: 'encrypted-ciphertext' }),
    );

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    await handler.main(
      {
        id: KV_ID,
        key: 'app.my.secret',
        type: ToolsKeyValueTypeEnum.SECRET,
        value: 'plaintext-secret',
        isCached: false,
        isActive: true,
      },
      handlerMeta,
    );

    // serializeValueByType must be called to encrypt the value BEFORE persist.
    expect(configService.serializeValueByType).toHaveBeenCalledWith(
      'plaintext-secret',
      ToolsKeyValueTypeEnum.SECRET,
    );

    // createService must receive the ciphertext, NOT the plaintext.
    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'encrypted-ciphertext' }),
      handlerMeta,
    );
  });

  it('does NOT call serializeValueByType for non-SECRET types', async () => {
    findByIdService.main.mockResolvedValue(
      buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.BOOLEAN, value: 'true' }),
    );

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    await handler.main(
      {
        id: KV_ID,
        key: 'app.flag',
        type: ToolsKeyValueTypeEnum.BOOLEAN,
        value: 'true',
        isCached: false,
        isActive: true,
      },
      handlerMeta,
    );

    expect(configService.serializeValueByType).not.toHaveBeenCalled();
  });

  it('does NOT call serializeValueByType when value is null (SECRET with no value)', async () => {
    findByIdService.main.mockResolvedValue(
      buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, value: null }),
    );

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    await handler.main(
      {
        id: KV_ID,
        key: 'app.my.secret',
        type: ToolsKeyValueTypeEnum.SECRET,
        value: null,
        isCached: false,
        isActive: true,
      },
      handlerMeta,
    );

    expect(configService.serializeValueByType).not.toHaveBeenCalled();
  });

  // ─── Sentinel ─────────────────────────────────────────────────────────────

  it('sentinel: confirms createService IS called once (not a no-op handler)', async () => {
    findByIdService.main.mockResolvedValue(buildFakeKeyValue());

    await handler.main(
      {
        id: KV_ID,
        key: 'app.flag',
        type: ToolsKeyValueTypeEnum.STRING,
        value: 'hello',
        isCached: false,
        isActive: true,
      },
      undefined,
    );

    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('returns the created SECRET row with a null value', async () => {
    configService.serializeValueByType.mockReturnValue('encrypted-ciphertext');
    findByIdService.main.mockResolvedValue(
      buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, value: 'encrypted-ciphertext' }),
    );

    const result = await handler.main(
      {
        id: KV_ID,
        key: 'app.my.secret',
        type: ToolsKeyValueTypeEnum.SECRET,
        value: 'plaintext-secret',
        isCached: false,
        isActive: true,
      },
      { timezone: 'UTC', repositoryOptions: { auditing: null } },
    );

    expect(result.value).toBeNull();
  });
});
