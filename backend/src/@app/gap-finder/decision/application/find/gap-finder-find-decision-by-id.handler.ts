/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecision } from '@api/graphql';
import { GapFinderFindDecisionByIdService } from '@app/gap-finder/decision';
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindDecisionByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindDecisionByIdService) {}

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

    return decision;
  }
}
