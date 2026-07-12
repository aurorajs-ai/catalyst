import { IAM_CUSTOM_FIELD_DEFINITION_READER } from '@bridges/iam/custom-field';
import { ToolsCustomFieldDefinitionReaderAdapter } from '@bridges/tools/custom-field/adapters';
import { Provider } from '@nestjs/common';

export const iamCustomFieldDefinitionReaderBridge: Provider = {
  provide: IAM_CUSTOM_FIELD_DEFINITION_READER,
  useExisting: ToolsCustomFieldDefinitionReaderAdapter,
};
