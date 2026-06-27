import { ToolsKeyValueConfigAdapter } from '@bridges/tools/key-value/adapters';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports';
import { Provider } from '@nestjs/common';

export const toolsKeyValueConfigBridge: Provider = {
  provide: TOOLS_KEY_VALUE_CONFIG,
  useExisting: ToolsKeyValueConfigAdapter,
};
