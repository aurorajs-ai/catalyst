/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupEntity } from '@api/graphql';
import { ToolsDrizzleCustomFieldGroupEntityRepository } from '@app/tools/custom-field-group-entity';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetCustomFieldGroupEntitiesService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldGroupEntityRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroupEntity[]> {
    return await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
