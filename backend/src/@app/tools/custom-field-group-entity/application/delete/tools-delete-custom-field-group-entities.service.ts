/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsDrizzleCustomFieldGroupEntityRepository } from '@app/tools/custom-field-group-entity';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteCustomFieldGroupEntitiesService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldGroupEntityRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const customFieldGroupEntities = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (customFieldGroupEntities.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
