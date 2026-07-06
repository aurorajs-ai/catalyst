/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea, GapFinderUpdateInvestmentIdeasInput } from '@api/graphql';
import {
  GapFinderGetInvestmentIdeasService,
  GapFinderUpdateInvestmentIdeasService,
} from '@app/gap-finder/investment-idea';
import { GapFinderInvestmentIdeaFieldSchema } from '@app/gap-finder/investment-idea/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateInvestmentIdeasHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateInvestmentIdeasService,
    private readonly getService: GapFinderGetInvestmentIdeasService,
  ) {}

  @EmitEvent('gapFinder.investmentIdea.updated')
  @ApplySchema(GapFinderInvestmentIdeaFieldSchema)
  async main(
    payload: GapFinderUpdateInvestmentIdeasInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderInvestmentIdea[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
