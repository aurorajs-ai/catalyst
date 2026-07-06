/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial } from '@api/graphql';
import { GapFinderDrizzleAnnualFinancialRepository } from '@app/gap-finder/annual-financial';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindAnnualFinancialByIdService {
  constructor(private readonly repository: GapFinderDrizzleAnnualFinancialRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnnualFinancial> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
