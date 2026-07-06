/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea } from '@api/graphql';
import { GapFinderFindInvestmentIdeaService } from '@app/gap-finder/investment-idea';
import { GapFinderInvestmentIdeaFieldSchema } from '@app/gap-finder/investment-idea/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindInvestmentIdeaHandler {
  constructor(private readonly findService: GapFinderFindInvestmentIdeaService) {}

  @Format(GapFinderInvestmentIdeaFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderInvestmentIdea> {
    const investmentIdea = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!investmentIdea) {
      throw new NotFoundException(`GapFinderInvestmentIdea not found`);
    }

    return investmentIdea;
  }
}
