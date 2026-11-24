/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCustomFieldDefinition } from '@api/graphql.js';
import { ToolsDeleteCustomFieldDefinitionsService } from '@app/tools/custom-field-definition/application/delete/tools-delete-custom-field-definitions.service.js';
import { ToolsGetCustomFieldDefinitionsService } from '@app/tools/custom-field-definition/application/get/tools-get-custom-field-definitions.service.js';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteCustomFieldDefinitionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteCustomFieldDefinitionsService,
    private readonly getService: ToolsGetCustomFieldDefinitionsService,
  ) {}

  @EmitEvent('tools.customFieldDefinition.deleted')
  @Format(ToolsCustomFieldDefinitionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldDefinition[]> {
    const customFieldDefinitions = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return customFieldDefinitions;
  }
}
