/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsDrizzleKeyValueRepository } from '@app/tools/key-value/infrastructure/drizzle/tools-drizzle-key-value.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteKeyValueByIdService {
  constructor(private readonly repository: ToolsDrizzleKeyValueRepository) {}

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
