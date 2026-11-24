/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCustomFieldDefinition } from '@api/graphql.js';
import { ToolsFindCustomFieldDefinitionByIdService } from '@app/tools/custom-field-definition/application/find/tools-find-custom-field-definition-by-id.service.js';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldDefinitionByIdHandler {
  constructor(private readonly findByIdService: ToolsFindCustomFieldDefinitionByIdService) {}

  @Format(ToolsCustomFieldDefinitionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldDefinition> {
    const customFieldDefinition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldDefinition) {
      throw new NotFoundException(`ToolsCustomFieldDefinition with id: ${id}, not found`);
    }

    return customFieldDefinition;
  }
}
