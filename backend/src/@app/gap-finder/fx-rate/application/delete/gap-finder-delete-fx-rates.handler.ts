/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate } from '@api/graphql';
import { GapFinderDeleteFxRatesService, GapFinderGetFxRatesService } from '@app/gap-finder/fx-rate';
import { GapFinderFxRateFieldSchema } from '@app/gap-finder/fx-rate/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteFxRatesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: GapFinderDeleteFxRatesService,
    private readonly getService: GapFinderGetFxRatesService,
  ) {}

  @EmitEvent('gapFinder.fxRate.deleted')
  @Format(GapFinderFxRateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderFxRate[]> {
    const fxRates = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return fxRates;
  }
}
