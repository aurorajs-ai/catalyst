/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderCreateInvestmentIdeaInput } from '@api/graphql';
import { GapFinderCreateInvestmentIdeasService } from '@app/gap-finder/investment-idea';
import { GapFinderInvestmentIdeaFieldSchema } from '@app/gap-finder/investment-idea/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateInvestmentIdeasHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateInvestmentIdeasService,
  ) {}

  @EmitEvent('gapFinder.investmentIdea.created', { returnInputPayload: true })
  @ApplySchema(GapFinderInvestmentIdeaFieldSchema)
  async main(
    payload: GapFinderCreateInvestmentIdeaInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
