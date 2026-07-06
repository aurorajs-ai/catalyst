/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea } from '@api/graphql';
import {
  GapFinderDeleteInvestmentIdeaByIdService,
  GapFinderFindInvestmentIdeaByIdService,
} from '@app/gap-finder/investment-idea';
import { GapFinderInvestmentIdeaFieldSchema } from '@app/gap-finder/investment-idea/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteInvestmentIdeaByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteInvestmentIdeaByIdService,
    private readonly findByIdService: GapFinderFindInvestmentIdeaByIdService,
  ) {}

  @EmitEvent('gapFinder.investmentIdea.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return investmentIdea;
  }
}
