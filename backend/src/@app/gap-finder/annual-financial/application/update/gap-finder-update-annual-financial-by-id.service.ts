/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderUpdateAnnualFinancialByIdInput } from '@api/graphql';
import { GapFinderDrizzleAnnualFinancialRepository } from '@app/gap-finder/annual-financial';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateAnnualFinancialByIdService {
  constructor(private readonly repository: GapFinderDrizzleAnnualFinancialRepository) {}

  async main(
    payload: GapFinderUpdateAnnualFinancialByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
