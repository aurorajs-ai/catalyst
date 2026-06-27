/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { ToolsUpdateKeyValueByIdInput } from '@api/graphql';
import { ToolsSequelizeKeyValueRepository } from '@app/tools/key-value';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateKeyValueByIdService {
  constructor(private readonly repository: ToolsSequelizeKeyValueRepository) {}

  async main(
    payload: ToolsUpdateKeyValueByIdInput,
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
