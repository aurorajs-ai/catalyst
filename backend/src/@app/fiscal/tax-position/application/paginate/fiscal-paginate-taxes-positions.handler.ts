/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FiscalPaginateTaxesPositionsService } from '@app/fiscal/tax-position/application/paginate/fiscal-paginate-taxes-positions.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalPaginateTaxesPositionsHandler {
  constructor(private readonly paginateService: FiscalPaginateTaxesPositionsService) {}

  @Format(FiscalTaxPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
