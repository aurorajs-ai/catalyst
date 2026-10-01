import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsCreateKeyValuesHandler } from '@app/tools/key-value/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsKeyValueSeederAdapter } from './tools-key-value-seeder.adapter.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const KV_ID = '3bc2bb42-ec89-4af3-9778-558a16e6250f';

const items = [
  {
    id: KV_ID,
    key: 'businessPartnerPortal.iamProvisioning.contactRoleId',
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: true,
    isActive: true,
    description: 'Role ID for the business partner portal contacts',
  },
];

const options = {
  conflictTarget: ['id'],
  conflictUpdateFields: ['key', 'type', 'description'],
};

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('ToolsKeyValueSeederAdapter', () => {
  let adapter: ToolsKeyValueSeederAdapter;
  let handler: { main: Mock };

  beforeEach(async () => {
    handler = { main: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsKeyValueSeederAdapter,
        { provide: ToolsCreateKeyValuesHandler, useValue: handler },
      ],
    }).compile();

    adapter = module.get(ToolsKeyValueSeederAdapter);
  });

  describe('seedAll', () => {
    it('forwards the items array untouched to ToolsCreateKeyValuesHandler.main', async () => {
      handler.main.mockResolvedValue(true);

      await adapter.seedAll(items, options);

      expect(handler.main).toHaveBeenCalledTimes(1);
      expect(handler.main).toHaveBeenCalledWith(items, expect.any(Object));
    });

    it('threads the given options as handlerMeta.repositoryOptions (would fail if options are dropped or replaced)', async () => {
      handler.main.mockResolvedValue(true);

      await adapter.seedAll(items, options);

      expect(handler.main).toHaveBeenCalledWith(
        items,
        expect.objectContaining({ repositoryOptions: options }),
      );
    });

    it('threads process.env.TZ as handlerMeta.timezone (would fail if the timezone stops propagating)', async () => {
      const previousTz = process.env.TZ;
      process.env.TZ = 'Europe/Madrid';
      handler.main.mockResolvedValue(true);

      try {
        await adapter.seedAll(items, options);

        expect(handler.main).toHaveBeenCalledWith(
          items,
          expect.objectContaining({ timezone: 'Europe/Madrid' }),
        );
      } finally {
        process.env.TZ = previousTz;
      }
    });
  });

  describe('type conformance', () => {
    it('adapter implements IToolsKeyValueSeeder contract (seedAll present)', () => {
      expect(typeof adapter.seedAll).toBe('function');
    });
  });
});
