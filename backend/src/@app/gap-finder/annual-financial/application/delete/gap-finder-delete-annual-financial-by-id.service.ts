/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderDrizzleAnnualFinancialRepository } from '@app/gap-finder/annual-financial';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteAnnualFinancialByIdService {
  constructor(private readonly repository: GapFinderDrizzleAnnualFinancialRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const annualFinancial = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(annualFinancial.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
