/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderDrizzleAnnualFinancialRepository } from '@app/gap-finder/annual-financial';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteAnnualFinancialsService {
  constructor(private readonly repository: GapFinderDrizzleAnnualFinancialRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const annualFinancials = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (annualFinancials.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
