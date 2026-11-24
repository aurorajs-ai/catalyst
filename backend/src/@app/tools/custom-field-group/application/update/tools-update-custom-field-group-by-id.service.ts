/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsUpdateCustomFieldGroupByIdInput } from '@api/graphql.js';
import { ToolsDrizzleCustomFieldGroupRepository } from '@app/tools/custom-field-group/infrastructure/drizzle/tools-drizzle-custom-field-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateCustomFieldGroupByIdService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldGroupRepository) {}

  async main(
    payload: ToolsUpdateCustomFieldGroupByIdInput,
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
