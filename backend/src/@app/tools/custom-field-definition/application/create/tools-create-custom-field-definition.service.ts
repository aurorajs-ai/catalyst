/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCreateCustomFieldDefinitionInput } from '@api/graphql.js';
import { ToolsDrizzleCustomFieldDefinitionRepository } from '@app/tools/custom-field-definition/infrastructure/drizzle/tools-drizzle-custom-field-definition.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateCustomFieldDefinitionService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldDefinitionRepository) {}

  async main(
    payload: ToolsCreateCustomFieldDefinitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
