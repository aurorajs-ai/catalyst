/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation } from '@api/graphql';
import { GapFinderDrizzleSpecialSituationRepository } from '@app/gap-finder/special-situation';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindSpecialSituationByIdService {
  constructor(private readonly repository: GapFinderDrizzleSpecialSituationRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSpecialSituation> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
