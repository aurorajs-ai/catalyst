/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { ToolsCreateKeyValueInput } from '@api/graphql';
import { ToolsSequelizeKeyValueRepository } from '@app/tools/key-value';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateKeyValuesService {
  constructor(private readonly repository: ToolsSequelizeKeyValueRepository) {}

  async main(payload: ToolsCreateKeyValueInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
