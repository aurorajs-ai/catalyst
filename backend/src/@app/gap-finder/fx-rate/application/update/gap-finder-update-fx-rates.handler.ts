/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate, GapFinderUpdateFxRatesInput } from '@api/graphql';
import { GapFinderGetFxRatesService, GapFinderUpdateFxRatesService } from '@app/gap-finder/fx-rate';
import { GapFinderFxRateFieldSchema } from '@app/gap-finder/fx-rate/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateFxRatesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateFxRatesService,
    private readonly getService: GapFinderGetFxRatesService,
  ) {}

  @EmitEvent('gapFinder.fxRate.updated')
  @ApplySchema(GapFinderFxRateFieldSchema)
  async main(
    payload: GapFinderUpdateFxRatesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderFxRate[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
