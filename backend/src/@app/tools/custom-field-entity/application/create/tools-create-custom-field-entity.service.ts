/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCreateCustomFieldEntityInput } from '@api/graphql.js';
import { ToolsDrizzleCustomFieldEntityRepository } from '@app/tools/custom-field-entity/infrastructure/drizzle/tools-drizzle-custom-field-entity.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateCustomFieldEntityService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldEntityRepository) {}

  async main(payload: ToolsCreateCustomFieldEntityInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
