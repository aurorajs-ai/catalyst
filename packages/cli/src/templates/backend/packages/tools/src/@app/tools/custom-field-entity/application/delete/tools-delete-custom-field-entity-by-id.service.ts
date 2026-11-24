/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsDrizzleCustomFieldEntityRepository } from '@app/tools/custom-field-entity/infrastructure/drizzle/tools-drizzle-custom-field-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteCustomFieldEntityByIdService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldEntityRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const customFieldEntity = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(customFieldEntity.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
