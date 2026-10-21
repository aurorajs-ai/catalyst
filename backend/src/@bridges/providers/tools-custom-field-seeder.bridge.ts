import { ToolsCustomFieldSeederAdapter } from '@bridges/tools/custom-field/adapters/index.js';
import { TOOLS_CUSTOM_FIELD_SEEDER } from '@bridges/tools/custom-field/index.js';
import { Provider } from '@nestjs/common';

export const toolsCustomFieldSeederBridge: Provider = {
  provide: TOOLS_CUSTOM_FIELD_SEEDER,
  useExisting: ToolsCustomFieldSeederAdapter,
};
