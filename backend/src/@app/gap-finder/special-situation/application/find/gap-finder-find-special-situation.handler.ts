/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation } from '@api/graphql';
import { GapFinderFindSpecialSituationService } from '@app/gap-finder/special-situation';
import { GapFinderSpecialSituationFieldSchema } from '@app/gap-finder/special-situation/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindSpecialSituationHandler {
  constructor(private readonly findService: GapFinderFindSpecialSituationService) {}

  @Format(GapFinderSpecialSituationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSpecialSituation> {
    const specialSituation = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!specialSituation) {
      throw new NotFoundException(`GapFinderSpecialSituation not found`);
    }

    return specialSituation;
  }
}
