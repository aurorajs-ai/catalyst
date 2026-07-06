/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderCreateInvestmentIdeaInput, GapFinderInvestmentIdea } from '@api/graphql';
import {
  GapFinderCreateInvestmentIdeaService,
  GapFinderFindInvestmentIdeaByIdService,
} from '@app/gap-finder/investment-idea';
import { GapFinderInvestmentIdeaFieldSchema } from '@app/gap-finder/investment-idea/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateInvestmentIdeaHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateInvestmentIdeaService,
    private readonly findByIdService: GapFinderFindInvestmentIdeaByIdService,
  ) {}

  @EmitEvent('gapFinder.investmentIdea.created')
  @ApplySchema(GapFinderInvestmentIdeaFieldSchema)
  async main(
    payload: GapFinderCreateInvestmentIdeaInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderInvestmentIdea> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
