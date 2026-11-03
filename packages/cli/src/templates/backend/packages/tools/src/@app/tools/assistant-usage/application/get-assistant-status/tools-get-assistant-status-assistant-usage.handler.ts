import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { Injectable } from '@nestjs/common';

/**
 * Whether the assistant switch is on. Without the `tools.assistant.ask` permission the query itself
 * is forbidden, which the chat reads as unavailable, so no permission is checked here.
 */
@Injectable()
export class ToolsGetAssistantStatusAssistantUsageHandler {
  constructor(private readonly keyValueConfig: ToolsKeyValueConfigService) {}

  async main(): Promise<{ isAvailable: boolean }> {
    return {
      isAvailable: (await this.keyValueConfig.getKeyValue('tools.assistant.isEnabled')) === true,
    };
  }
}
