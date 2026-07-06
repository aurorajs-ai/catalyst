/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial } from '@api/graphql';
import { GapFinderGetAnnualFinancialsService } from '@app/gap-finder/annual-financial';
import { GapFinderAnnualFinancialFieldSchema } from '@app/gap-finder/annual-financial/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetAnnualFinancialsHandler {
  constructor(private readonly getService: GapFinderGetAnnualFinancialsService) {}

  @Format(GapFinderAnnualFinancialFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnnualFinancial[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
