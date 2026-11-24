/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCustomFieldDefinition } from '@api/graphql.js';
import { ToolsFindCustomFieldDefinitionService } from '@app/tools/custom-field-definition/application/find/tools-find-custom-field-definition.service.js';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldDefinitionHandler {
  constructor(private readonly findService: ToolsFindCustomFieldDefinitionService) {}

  @Format(ToolsCustomFieldDefinitionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldDefinition> {
    const customFieldDefinition = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!customFieldDefinition) {
      throw new NotFoundException(`ToolsCustomFieldDefinition not found`);
    }

    return customFieldDefinition;
  }
}
