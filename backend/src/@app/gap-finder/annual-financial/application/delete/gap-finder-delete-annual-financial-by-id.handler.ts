/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial } from '@api/graphql';
import {
  GapFinderDeleteAnnualFinancialByIdService,
  GapFinderFindAnnualFinancialByIdService,
} from '@app/gap-finder/annual-financial';
import { GapFinderAnnualFinancialFieldSchema } from '@app/gap-finder/annual-financial/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteAnnualFinancialByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteAnnualFinancialByIdService,
    private readonly findByIdService: GapFinderFindAnnualFinancialByIdService,
  ) {}

  @EmitEvent('gapFinder.annualFinancial.deleted')
  @Format(GapFinderAnnualFinancialFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnnualFinancial> {
    const annualFinancial = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!annualFinancial) {
      throw new NotFoundException(`GapFinderAnnualFinancial with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return annualFinancial;
  }
}
