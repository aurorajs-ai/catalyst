/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReview } from '@api/graphql';
import {
  GapFinderDeleteDecisionReviewByIdService,
  GapFinderFindDecisionReviewByIdService,
} from '@app/gap-finder/decision-review';
import { GapFinderDecisionReviewFieldSchema } from '@app/gap-finder/decision-review/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteDecisionReviewByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteDecisionReviewByIdService,
    private readonly findByIdService: GapFinderFindDecisionReviewByIdService,
  ) {}

  @EmitEvent('gapFinder.decisionReview.deleted')
  @Format(GapFinderDecisionReviewFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecisionReview> {
    const decisionReview = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!decisionReview) {
      throw new NotFoundException(`GapFinderDecisionReview with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return decisionReview;
  }
}
