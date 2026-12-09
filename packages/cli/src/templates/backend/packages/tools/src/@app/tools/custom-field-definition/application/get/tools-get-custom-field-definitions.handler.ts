/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCustomFieldDefinition } from '@api/graphql.js';
import { ToolsGetCustomFieldDefinitionsService } from '@app/tools/custom-field-definition/application/get/tools-get-custom-field-definitions.service.js';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetCustomFieldDefinitionsHandler {
  constructor(private readonly getService: ToolsGetCustomFieldDefinitionsService) {}

  @Format(ToolsCustomFieldDefinitionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldDefinition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
