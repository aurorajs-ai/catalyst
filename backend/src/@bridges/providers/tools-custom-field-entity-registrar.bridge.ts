import { ToolsCustomFieldEntityRegistrarAdapter } from '@bridges/tools/custom-field-entity/adapters';
import { TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR } from '@bridges/tools/custom-field-entity/ports';
import { Provider } from '@nestjs/common';

export const toolsCustomFieldEntityRegistrarBridge: Provider = {
  provide: TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR,
  useExisting: ToolsCustomFieldEntityRegistrarAdapter,
};
