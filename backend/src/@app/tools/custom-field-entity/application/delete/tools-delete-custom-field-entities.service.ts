/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsDrizzleCustomFieldEntityRepository } from '@app/tools/custom-field-entity/infrastructure/drizzle/tools-drizzle-custom-field-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteCustomFieldEntitiesService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldEntityRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const customFieldEntities = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (customFieldEntities.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
