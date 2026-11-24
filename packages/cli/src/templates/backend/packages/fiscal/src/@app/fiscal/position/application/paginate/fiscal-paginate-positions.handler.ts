/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FiscalPaginatePositionsService } from '@app/fiscal/position/application/paginate/fiscal-paginate-positions.service.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalPaginatePositionsHandler {
  constructor(private readonly paginateService: FiscalPaginatePositionsService) {}

  @Format(FiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
