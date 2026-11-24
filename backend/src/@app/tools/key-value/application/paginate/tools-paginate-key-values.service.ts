/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsKeyValue } from '@api/graphql.js';
import { ToolsDrizzleKeyValueRepository } from '@app/tools/key-value/infrastructure/drizzle/tools-drizzle-key-value.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateKeyValuesService {
  constructor(private readonly repository: ToolsDrizzleKeyValueRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<ToolsKeyValue>> {
    return await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
