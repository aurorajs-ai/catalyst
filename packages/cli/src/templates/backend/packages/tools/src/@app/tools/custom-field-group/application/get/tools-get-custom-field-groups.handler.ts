/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsCustomFieldGroup } from '@api/graphql.js';
import { ToolsGetCustomFieldGroupsService } from '@app/tools/custom-field-group/application/get/tools-get-custom-field-groups.service.js';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetCustomFieldGroupsHandler {
  constructor(private readonly getService: ToolsGetCustomFieldGroupsService) {}

  @Format(ToolsCustomFieldGroupFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroup[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
