/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ToolsPaginateKeyValuesService } from '@app/tools/key-value/application/paginate/tools-paginate-key-values.service';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateKeyValuesHandler {
  constructor(private readonly paginateService: ToolsPaginateKeyValuesService) {}

  @Format(ToolsKeyValueFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
