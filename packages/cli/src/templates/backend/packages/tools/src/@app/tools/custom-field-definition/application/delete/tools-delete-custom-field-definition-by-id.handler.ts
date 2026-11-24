/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCustomFieldDefinition } from '@api/graphql.js';
import { ToolsDeleteCustomFieldDefinitionByIdService } from '@app/tools/custom-field-definition/application/delete/tools-delete-custom-field-definition-by-id.service.js';
import { ToolsFindCustomFieldDefinitionByIdService } from '@app/tools/custom-field-definition/application/find/tools-find-custom-field-definition-by-id.service.js';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteCustomFieldDefinitionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteCustomFieldDefinitionByIdService,
    private readonly findByIdService: ToolsFindCustomFieldDefinitionByIdService,
  ) {}

  @EmitEvent('tools.customFieldDefinition.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return customFieldDefinition;
  }
}
