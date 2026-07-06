/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderUpdateAnnualFinancialsInput } from '@api/graphql';
import { GapFinderDrizzleAnnualFinancialRepository } from '@app/gap-finder/annual-financial';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateAnnualFinancialsService {
  constructor(private readonly repository: GapFinderDrizzleAnnualFinancialRepository) {}

  async main(
    payload: GapFinderUpdateAnnualFinancialsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
