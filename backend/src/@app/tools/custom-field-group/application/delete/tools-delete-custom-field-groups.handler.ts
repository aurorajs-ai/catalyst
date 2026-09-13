/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCustomFieldGroup } from '@api/graphql';
import { ToolsDeleteCustomFieldGroupsService } from '@app/tools/custom-field-group/application/delete/tools-delete-custom-field-groups.service';
import { ToolsGetCustomFieldGroupsService } from '@app/tools/custom-field-group/application/get/tools-get-custom-field-groups.service';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteCustomFieldGroupsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteCustomFieldGroupsService,
    private readonly getService: ToolsGetCustomFieldGroupsService,
  ) {}

  @EmitEvent('tools.customFieldGroup.deleted')
  @Format(ToolsCustomFieldGroupFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroup[]> {
    const customFieldGroups = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return customFieldGroups;
  }
}
