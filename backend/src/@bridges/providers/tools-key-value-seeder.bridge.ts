import { ToolsKeyValueSeederAdapter } from '@bridges/tools/key-value/adapters';
import { TOOLS_KEY_VALUE_SEEDER } from '@bridges/tools/key-value/ports';
import { Provider } from '@nestjs/common';

export const toolsKeyValueSeederBridge: Provider = {
  provide: TOOLS_KEY_VALUE_SEEDER,
  useExisting: ToolsKeyValueSeederAdapter,
};
