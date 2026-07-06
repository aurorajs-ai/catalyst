/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate } from '@api/graphql';
import {
  GapFinderDeleteAnalystEstimateByIdService,
  GapFinderFindAnalystEstimateByIdService,
} from '@app/gap-finder/analyst-estimate';
import { GapFinderAnalystEstimateFieldSchema } from '@app/gap-finder/analyst-estimate/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteAnalystEstimateByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteAnalystEstimateByIdService,
    private readonly findByIdService: GapFinderFindAnalystEstimateByIdService,
  ) {}

  @EmitEvent('gapFinder.analystEstimate.deleted')
  @Format(GapFinderAnalystEstimateFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnalystEstimate> {
    const analystEstimate = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!analystEstimate) {
      throw new NotFoundException(`GapFinderAnalystEstimate with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return analystEstimate;
  }
}
