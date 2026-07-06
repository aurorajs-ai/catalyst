/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateAiPricesService } from '@app/gap-finder/ai-price';
import { GapFinderAiPriceFieldSchema } from '@app/gap-finder/ai-price/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateAiPricesHandler {
  constructor(private readonly paginateService: GapFinderPaginateAiPricesService) {}

  @Format(GapFinderAiPriceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
