import { ToolsCustomFieldEntityRegistrarAdapter } from '@bridges/tools/custom-field-entity/adapters/index.js';
import { TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR } from '@bridges/tools/custom-field-entity/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsCustomFieldEntityRegistrarBridge: Provider = {
  provide: TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR,
  useExisting: ToolsCustomFieldEntityRegistrarAdapter,
};
