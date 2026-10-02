/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCustomFieldGroup } from '@api/graphql.js';
import { ToolsFindCustomFieldGroupService } from '@app/tools/custom-field-group/application/find/tools-find-custom-field-group.service.js';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldGroupHandler {
  constructor(private readonly findService: ToolsFindCustomFieldGroupService) {}

  @Format(ToolsCustomFieldGroupFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroup> {
    const customFieldGroup = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!customFieldGroup) {
      throw new NotFoundException(`ToolsCustomFieldGroup not found`);
    }

    return customFieldGroup;
  }
}
