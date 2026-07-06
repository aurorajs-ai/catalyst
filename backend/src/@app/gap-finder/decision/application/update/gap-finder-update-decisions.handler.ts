/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecision, GapFinderUpdateDecisionsInput } from '@api/graphql';
import {
  GapFinderGetDecisionsService,
  GapFinderUpdateDecisionsService,
} from '@app/gap-finder/decision';
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateDecisionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateDecisionsService,
    private readonly getService: GapFinderGetDecisionsService,
  ) {}

  @EmitEvent('gapFinder.decision.updated')
  @ApplySchema(GapFinderDecisionFieldSchema)
  async main(
    payload: GapFinderUpdateDecisionsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecision[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
