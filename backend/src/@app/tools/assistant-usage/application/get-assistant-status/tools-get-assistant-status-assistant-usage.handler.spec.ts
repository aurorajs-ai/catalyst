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

    await expect(handler.main()).resolves.toEqual({ isAvailable: true });
    expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith('tools.assistant.isEnabled');
  });

  it.each([null, undefined, false, 'true', 1])(
    'is not available when the switch is %j',
    async (value) => {
      keyValueConfig.getKeyValue.mockResolvedValue(value);

      await expect(handler.main()).resolves.toEqual({ isAvailable: false });
    },
  );
});
