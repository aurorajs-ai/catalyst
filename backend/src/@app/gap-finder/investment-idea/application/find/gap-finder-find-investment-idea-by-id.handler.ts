/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea } from '@api/graphql';
import { GapFinderFindInvestmentIdeaByIdService } from '@app/gap-finder/investment-idea';
import { GapFinderInvestmentIdeaFieldSchema } from '@app/gap-finder/investment-idea/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindInvestmentIdeaByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindInvestmentIdeaByIdService) {}

  @Format(GapFinderInvestmentIdeaFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderInvestmentIdea> {
    const investmentIdea = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!investmentIdea) {
      throw new NotFoundException(`GapFinderInvestmentIdea with id: ${id}, not found`);
    }

    return investmentIdea;
  }
}
