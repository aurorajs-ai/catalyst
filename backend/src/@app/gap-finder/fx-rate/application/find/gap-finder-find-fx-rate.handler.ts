/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate } from '@api/graphql';
import { GapFinderFindFxRateService } from '@app/gap-finder/fx-rate';
import { GapFinderFxRateFieldSchema } from '@app/gap-finder/fx-rate/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindFxRateHandler {
  constructor(private readonly findService: GapFinderFindFxRateService) {}

  @Format(GapFinderFxRateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderFxRate> {
    const fxRate = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!fxRate) {
      throw new NotFoundException(`GapFinderFxRate not found`);
    }

    return fxRate;
  }
}
