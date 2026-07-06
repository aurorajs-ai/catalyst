/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial } from '@api/graphql';
import { GapFinderFindAnnualFinancialService } from '@app/gap-finder/annual-financial';
import { GapFinderAnnualFinancialFieldSchema } from '@app/gap-finder/annual-financial/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindAnnualFinancialHandler {
  constructor(private readonly findService: GapFinderFindAnnualFinancialService) {}

  @Format(GapFinderAnnualFinancialFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnnualFinancial> {
    const annualFinancial = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!annualFinancial) {
      throw new NotFoundException(`GapFinderAnnualFinancial not found`);
    }

    return annualFinancial;
  }
}
