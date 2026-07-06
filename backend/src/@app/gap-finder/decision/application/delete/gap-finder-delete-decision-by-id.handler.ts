/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecision } from '@api/graphql';
import {
  GapFinderDeleteDecisionByIdService,
  GapFinderFindDecisionByIdService,
} from '@app/gap-finder/decision';
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteDecisionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteDecisionByIdService,
    private readonly findByIdService: GapFinderFindDecisionByIdService,
  ) {}

  @EmitEvent('gapFinder.decision.deleted')
  @Format(GapFinderDecisionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecision> {
    const decision = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!decision) {
      throw new NotFoundException(`GapFinderDecision with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return decision;
  }
}
