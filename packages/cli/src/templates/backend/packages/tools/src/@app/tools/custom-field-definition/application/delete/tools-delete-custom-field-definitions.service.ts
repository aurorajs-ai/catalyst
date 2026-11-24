/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsDrizzleCustomFieldDefinitionRepository } from '@app/tools/custom-field-definition/infrastructure/drizzle/tools-drizzle-custom-field-definition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteCustomFieldDefinitionsService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldDefinitionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const customFieldDefinitions = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (customFieldDefinitions.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
