/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial, GapFinderCreateAnnualFinancialInput } from '@api/graphql';
import {
  GapFinderCreateAnnualFinancialService,
  GapFinderFindAnnualFinancialByIdService,
} from '@app/gap-finder/annual-financial';
import { GapFinderAnnualFinancialFieldSchema } from '@app/gap-finder/annual-financial/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateAnnualFinancialHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateAnnualFinancialService,
    private readonly findByIdService: GapFinderFindAnnualFinancialByIdService,
  ) {}

  @EmitEvent('gapFinder.annualFinancial.created')
  @ApplySchema(GapFinderAnnualFinancialFieldSchema)
  async main(
    payload: GapFinderCreateAnnualFinancialInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnnualFinancial> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
