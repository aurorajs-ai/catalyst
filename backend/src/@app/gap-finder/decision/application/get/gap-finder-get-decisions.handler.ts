/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecision } from '@api/graphql';
import { GapFinderGetDecisionsService } from '@app/gap-finder/decision';
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetDecisionsHandler {
  constructor(private readonly getService: GapFinderGetDecisionsService) {}

  @Format(GapFinderDecisionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecision[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
