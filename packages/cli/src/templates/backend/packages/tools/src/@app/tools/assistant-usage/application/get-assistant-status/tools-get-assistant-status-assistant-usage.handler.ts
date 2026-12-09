import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { Injectable } from '@nestjs/common';

/**
 * Whether the assistant switch is on, and which voice listening modes the administrator enabled
 * (only a stored `true` turns a flag on). Without the `tools.assistant.ask` permission the query itself
 * is forbidden, which the chat reads as unavailable, so no permission is checked here.
 */
@Injectable()
export class ToolsGetAssistantStatusAssistantUsageHandler {
  constructor(private readonly keyValueConfig: ToolsKeyValueConfigService) {}

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  async main(): Promise<{
    isAvailable: boolean;
    isPushToTalkEnabled: boolean;
    isHandsFreeEnabled: boolean;
  }> {
    const [isAvailable, isPushToTalkEnabled, isHandsFreeEnabled] = await Promise.all([
      this.keyValueConfig.getKeyValue('tools.assistant.isEnabled'),
      this.keyValueConfig.getKeyValue('tools.assistant.isPushToTalkEnabled'),
      this.keyValueConfig.getKeyValue('tools.assistant.isHandsFreeEnabled'),
    ]);

    return {
      isAvailable: isAvailable === true,
      isPushToTalkEnabled: isPushToTalkEnabled === true,
      isHandsFreeEnabled: isHandsFreeEnabled === true,
    };
  }
}
