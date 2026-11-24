/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsDrizzleKeyValueRepository } from '@app/tools/key-value/infrastructure/drizzle/tools-drizzle-key-value.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteKeyValuesService {
  constructor(private readonly repository: ToolsDrizzleKeyValueRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const keyValues = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (keyValues.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
