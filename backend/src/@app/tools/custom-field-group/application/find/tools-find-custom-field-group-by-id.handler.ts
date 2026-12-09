/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsCustomFieldGroup } from '@api/graphql.js';
import { ToolsFindCustomFieldGroupByIdService } from '@app/tools/custom-field-group/application/find/tools-find-custom-field-group-by-id.service.js';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldGroupByIdHandler {
  constructor(private readonly findByIdService: ToolsFindCustomFieldGroupByIdService) {}

  @Format(ToolsCustomFieldGroupFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroup> {
    const customFieldGroup = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldGroup) {
      throw new NotFoundException(`ToolsCustomFieldGroup with id: ${id}, not found`);
    }

    return customFieldGroup;
  }
}
