/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateHistoricalPricesService } from '@app/gap-finder/historical-price';
import { GapFinderHistoricalPriceFieldSchema } from '@app/gap-finder/historical-price/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateHistoricalPricesHandler {
  constructor(private readonly paginateService: GapFinderPaginateHistoricalPricesService) {}

  @Format(GapFinderHistoricalPriceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
