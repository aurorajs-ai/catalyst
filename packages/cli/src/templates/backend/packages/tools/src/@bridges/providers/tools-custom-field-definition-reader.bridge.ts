import { ToolsCustomFieldDefinitionReaderAdapter } from '@bridges/tools/custom-field/adapters/index.js';
import { TOOLS_CUSTOM_FIELD_DEFINITION_READER } from '@bridges/tools/custom-field/index.js';
import { Provider } from '@nestjs/common';

export const toolsCustomFieldDefinitionReaderBridge: Provider = {
  provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  useExisting: ToolsCustomFieldDefinitionReaderAdapter,
};
