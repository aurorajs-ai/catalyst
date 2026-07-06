/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate } from '@api/graphql';
import { GapFinderGetFxRatesService } from '@app/gap-finder/fx-rate';
import { GapFinderFxRateFieldSchema } from '@app/gap-finder/fx-rate/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetFxRatesHandler {
  constructor(private readonly getService: GapFinderGetFxRatesService) {}

  @Format(GapFinderFxRateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderFxRate[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
