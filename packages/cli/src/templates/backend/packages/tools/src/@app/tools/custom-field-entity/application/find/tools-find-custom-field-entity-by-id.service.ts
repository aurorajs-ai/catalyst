/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntity } from '@api/graphql.js';
import { ToolsDrizzleCustomFieldEntityRepository } from '@app/tools/custom-field-entity/infrastructure/drizzle/tools-drizzle-custom-field-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldEntityByIdService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldEntityRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldEntity> {
    const customFieldEntity = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return customFieldEntity;
  }
}
