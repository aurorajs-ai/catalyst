/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial } from '@api/graphql';
import { GapFinderFindAnnualFinancialByIdService } from '@app/gap-finder/annual-financial';
import { GapFinderAnnualFinancialFieldSchema } from '@app/gap-finder/annual-financial/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindAnnualFinancialByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindAnnualFinancialByIdService) {}

  @Format(GapFinderAnnualFinancialFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnnualFinancial> {
    const annualFinancial = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!annualFinancial) {
      throw new NotFoundException(`GapFinderAnnualFinancial with id: ${id}, not found`);
    }

    return annualFinancial;
  }
}
