/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateAnnualFinancialsService } from '@app/gap-finder/annual-financial';
import { GapFinderAnnualFinancialFieldSchema } from '@app/gap-finder/annual-financial/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateAnnualFinancialsHandler {
  constructor(private readonly paginateService: GapFinderPaginateAnnualFinancialsService) {}

  @Format(GapFinderAnnualFinancialFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
