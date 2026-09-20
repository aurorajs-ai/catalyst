import { ToolsKeyValueSeederAdapter } from '@bridges/tools/key-value/adapters/index.js';
import { TOOLS_KEY_VALUE_SEEDER } from '@bridges/tools/key-value/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsKeyValueSeederBridge: Provider = {
  provide: TOOLS_KEY_VALUE_SEEDER,
  useExisting: ToolsKeyValueSeederAdapter,
};
