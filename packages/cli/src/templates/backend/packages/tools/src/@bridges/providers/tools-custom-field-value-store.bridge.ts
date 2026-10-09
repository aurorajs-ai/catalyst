import { ToolsCustomFieldValueStoreAdapter } from '@bridges/tools/custom-field/adapters/index.js';
import { TOOLS_CUSTOM_FIELD_VALUE_STORE } from '@bridges/tools/custom-field/index.js';
import { Provider } from '@nestjs/common';

export const toolsCustomFieldValueStoreBridge: Provider = {
  provide: TOOLS_CUSTOM_FIELD_VALUE_STORE,
  useExisting: ToolsCustomFieldValueStoreAdapter,
};
