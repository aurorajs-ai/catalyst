/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsCustomFieldGroup } from '@api/graphql.js';
import { ToolsDrizzleCustomFieldGroupRepository } from '@app/tools/custom-field-group/infrastructure/drizzle/tools-drizzle-custom-field-group.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateCustomFieldGroupsService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldGroupRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<ToolsCustomFieldGroup>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
