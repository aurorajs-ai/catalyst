/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderCreateAnnualFinancialInput } from '@api/graphql';
import { GapFinderCreateAnnualFinancialsService } from '@app/gap-finder/annual-financial';
import { GapFinderAnnualFinancialFieldSchema } from '@app/gap-finder/annual-financial/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateAnnualFinancialsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateAnnualFinancialsService,
  ) {}

  @EmitEvent('gapFinder.annualFinancial.created', { returnInputPayload: true })
  @ApplySchema(GapFinderAnnualFinancialFieldSchema)
  async main(
    payload: GapFinderCreateAnnualFinancialInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
