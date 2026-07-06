/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderDrizzleInvestmentIdeaRepository } from '@app/gap-finder/investment-idea';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteInvestmentIdeaByIdService {
  constructor(private readonly repository: GapFinderDrizzleInvestmentIdeaRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const investmentIdea = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(investmentIdea.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
