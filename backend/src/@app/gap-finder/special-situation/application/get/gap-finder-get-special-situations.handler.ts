/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation } from '@api/graphql';
import { GapFinderGetSpecialSituationsService } from '@app/gap-finder/special-situation';
import { GapFinderSpecialSituationFieldSchema } from '@app/gap-finder/special-situation/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetSpecialSituationsHandler {
  constructor(private readonly getService: GapFinderGetSpecialSituationsService) {}

  @Format(GapFinderSpecialSituationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSpecialSituation[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
