import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsKeyValueConfigAdapter } from './tools-key-value-config.adapter.js';

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('ToolsKeyValueConfigAdapter', () => {
  let adapter: ToolsKeyValueConfigAdapter;
  let configService: { getKeyValue: Mock; setKeyValue: Mock };

  beforeEach(async () => {
    configService = {
      getKeyValue: vi.fn(),
      setKeyValue: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsKeyValueConfigAdapter,
        { provide: ToolsKeyValueConfigService, useValue: configService },
      ],
    }).compile();

    adapter = module.get(ToolsKeyValueConfigAdapter);
  });

  describe('getKeyValue', () => {
    it('delegates to ToolsKeyValueConfigService.getKeyValue and returns the result', async () => {
      configService.getKeyValue.mockResolvedValue(true);

      const result = await adapter.getKeyValue('app.feature.enabled');

      expect(configService.getKeyValue).toHaveBeenCalledWith('app.feature.enabled');
      expect(result).toBe(true);
    });

    it('returns null when the service returns null', async () => {
      configService.getKeyValue.mockResolvedValue(null);

      const result = await adapter.getKeyValue('app.nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('setKeyValue', () => {
    it('delegates to ToolsKeyValueConfigService.setKeyValue with all three arguments', async () => {
      configService.setKeyValue.mockResolvedValue(undefined);

      await adapter.setKeyValue('app.retry.count', 5, ToolsKeyValueTypeEnum.NUMBER);

      expect(configService.setKeyValue).toHaveBeenCalledWith(
        'app.retry.count',
        5,
        ToolsKeyValueTypeEnum.NUMBER,
      );
    });

    it('sentinel: confirms the adapter is NOT implementing logic itself (pure delegation)', async () => {
      // If configService.setKeyValue is NOT called, the assertion fails — the adapter
      // cannot implement write logic itself without delegating.
      configService.setKeyValue.mockResolvedValue(undefined);

      await adapter.setKeyValue('app.flag', false, ToolsKeyValueTypeEnum.BOOLEAN);

      expect(configService.setKeyValue).toHaveBeenCalledTimes(1);
    });
  });

  describe('type conformance', () => {
    it('adapter implements IToolsKeyValueConfig contract (getKeyValue + setKeyValue present)', () => {
      expect(typeof adapter.getKeyValue).toBe('function');
      expect(typeof adapter.setKeyValue).toBe('function');
    });
  });
});
