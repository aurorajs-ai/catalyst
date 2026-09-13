/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsUpdateCustomFieldDefinitionByIdInput } from '@api/graphql';
import { ToolsDrizzleCustomFieldDefinitionRepository } from '@app/tools/custom-field-definition/infrastructure/drizzle/tools-drizzle-custom-field-definition.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateCustomFieldDefinitionByIdService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldDefinitionRepository) {}

  async main(
    payload: ToolsUpdateCustomFieldDefinitionByIdInput,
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
