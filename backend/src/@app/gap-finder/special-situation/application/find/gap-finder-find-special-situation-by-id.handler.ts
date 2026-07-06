/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation } from '@api/graphql';
import { GapFinderFindSpecialSituationByIdService } from '@app/gap-finder/special-situation';
import { GapFinderSpecialSituationFieldSchema } from '@app/gap-finder/special-situation/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindSpecialSituationByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindSpecialSituationByIdService) {}

  @Format(GapFinderSpecialSituationFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSpecialSituation> {
    const specialSituation = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!specialSituation) {
      throw new NotFoundException(`GapFinderSpecialSituation with id: ${id}, not found`);
    }

    return specialSituation;
  }
}
