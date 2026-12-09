import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { Test } from '@nestjs/testing';
import { ToolsGetAssistantStatusAssistantUsageHandler } from './tools-get-assistant-status-assistant-usage.handler.js';

describe('ToolsGetAssistantStatusAssistantUsageHandler', () => {
  let handler: ToolsGetAssistantStatusAssistantUsageHandler;
  const keyValueConfig = { getKeyValue: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsGetAssistantStatusAssistantUsageHandler,
        { provide: ToolsKeyValueConfigService, useValue: keyValueConfig },
      ],
    }).compile();

    handler = moduleRef.get(ToolsGetAssistantStatusAssistantUsageHandler);
  });

  it('is available when the switch is on', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue(true);

    await expect(handler.main()).resolves.toMatchObject({ isAvailable: true });
    expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith('tools.assistant.isEnabled');
  });

  it('reads each key-value into its own flag', async () => {
    keyValueConfig.getKeyValue.mockImplementation(async (key: string) =>
      key === 'tools.assistant.isPushToTalkEnabled' ? true : false,
    );

    await expect(handler.main()).resolves.toEqual({
      isAvailable: false,
      isPushToTalkEnabled: true,
      isHandsFreeEnabled: false,
    });

    keyValueConfig.getKeyValue.mockImplementation(async (key: string) =>
      key === 'tools.assistant.isHandsFreeEnabled' ? true : false,
    );

    await expect(handler.main()).resolves.toEqual({
      isAvailable: false,
      isPushToTalkEnabled: false,
      isHandsFreeEnabled: true,
    });
  });

  it.each(['isPushToTalkEnabled', 'isHandsFreeEnabled'] as const)(
    'does not let a non-boolean value turn on %s, nor change isAvailable',
    async (flag) => {
      for (const value of [null, undefined, false, 'true', 1]) {
        keyValueConfig.getKeyValue.mockResolvedValue(value);

        const status = await handler.main();

        expect(status[flag]).toBe(false);
        expect(status.isAvailable).toBe(false);
      }
    },
  );

  it.each([null, undefined, false, 'true', 1])(
    'is not available when the switch is %j',
    async (value) => {
      keyValueConfig.getKeyValue.mockResolvedValue(value);

      await expect(handler.main()).resolves.toMatchObject({ isAvailable: false });
    },
  );
});
