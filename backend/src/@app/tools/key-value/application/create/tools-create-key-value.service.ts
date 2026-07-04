/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { ToolsCreateKeyValueInput } from '@api/graphql';
import { ToolsDrizzleKeyValueRepository } from '@app/tools/key-value';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateKeyValueService {
  constructor(private readonly repository: ToolsDrizzleKeyValueRepository) {}

  async main(payload: ToolsCreateKeyValueInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
