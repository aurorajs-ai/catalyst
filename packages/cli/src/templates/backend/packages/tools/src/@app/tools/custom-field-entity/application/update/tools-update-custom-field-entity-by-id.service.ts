/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsUpdateCustomFieldEntityByIdInput } from '@api/graphql.js';
import { ToolsDrizzleCustomFieldEntityRepository } from '@app/tools/custom-field-entity/infrastructure/drizzle/tools-drizzle-custom-field-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateCustomFieldEntityByIdService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldEntityRepository) {}

  async main(
    payload: ToolsUpdateCustomFieldEntityByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
