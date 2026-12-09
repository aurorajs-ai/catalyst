/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsCustomFieldGroup } from '@api/graphql.js';
import { ToolsDrizzleCustomFieldGroupRepository } from '@app/tools/custom-field-group/infrastructure/drizzle/tools-drizzle-custom-field-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldGroupByIdService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldGroupRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroup> {
    const customFieldGroup = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return customFieldGroup;
  }
}
