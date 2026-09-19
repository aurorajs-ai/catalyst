import { ToolsKeyValueConfigAdapter } from '@bridges/tools/key-value/adapters/index.js';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsKeyValueConfigBridge: Provider = {
  provide: TOOLS_KEY_VALUE_CONFIG,
  useExisting: ToolsKeyValueConfigAdapter,
};
