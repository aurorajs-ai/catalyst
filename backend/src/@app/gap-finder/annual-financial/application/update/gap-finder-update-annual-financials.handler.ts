/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial, GapFinderUpdateAnnualFinancialsInput } from '@api/graphql';
import {
  GapFinderGetAnnualFinancialsService,
  GapFinderUpdateAnnualFinancialsService,
} from '@app/gap-finder/annual-financial';
import { GapFinderAnnualFinancialFieldSchema } from '@app/gap-finder/annual-financial/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateAnnualFinancialsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateAnnualFinancialsService,
    private readonly getService: GapFinderGetAnnualFinancialsService,
  ) {}

  @EmitEvent('gapFinder.annualFinancial.updated')
  @ApplySchema(GapFinderAnnualFinancialFieldSchema)
  async main(
    payload: GapFinderUpdateAnnualFinancialsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnnualFinancial[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
