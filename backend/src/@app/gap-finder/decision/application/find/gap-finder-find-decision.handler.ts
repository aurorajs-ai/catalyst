/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecision } from '@api/graphql';
import { GapFinderFindDecisionService } from '@app/gap-finder/decision';
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindDecisionHandler {
  constructor(private readonly findService: GapFinderFindDecisionService) {}

  @Format(GapFinderDecisionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecision> {
    const decision = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!decision) {
      throw new NotFoundException(`GapFinderDecision not found`);
    }

    return decision;
  }
}
