/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea } from '@api/graphql';
import { GapFinderDrizzleInvestmentIdeaRepository } from '@app/gap-finder/investment-idea';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindInvestmentIdeaByIdService {
  constructor(private readonly repository: GapFinderDrizzleInvestmentIdeaRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderInvestmentIdea> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
