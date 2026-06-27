/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { ToolsSequelizeKeyValueRepository } from '@app/tools/key-value';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteKeyValueByIdService {
  constructor(private readonly repository: ToolsSequelizeKeyValueRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const keyValue = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(keyValue.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
