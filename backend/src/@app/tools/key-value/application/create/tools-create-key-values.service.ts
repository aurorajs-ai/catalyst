/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsCreateKeyValueInput } from '@api/graphql.js';
import { ToolsDrizzleKeyValueRepository } from '@app/tools/key-value/infrastructure/drizzle/tools-drizzle-key-value.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateKeyValuesService {
  constructor(private readonly repository: ToolsDrizzleKeyValueRepository) {}

  async main(payload: ToolsCreateKeyValueInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
