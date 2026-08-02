/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial, GapFinderUpdateAnnualFinancialByIdInput } from '@api/graphql';
import {
  GapFinderFindAnnualFinancialByIdService,
  GapFinderUpdateAnnualFinancialByIdService,
} from '@app/gap-finder/annual-financial';
import { GapFinderAnnualFinancialFieldSchema } from '@app/gap-finder/annual-financial/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateAnnualFinancialByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateAnnualFinancialByIdService,
    private readonly findByIdService: GapFinderFindAnnualFinancialByIdService,
  ) {}

  @EmitEvent('gapFinder.annualFinancial.updated')
  @ApplySchema(GapFinderAnnualFinancialFieldSchema)
  async main(
    payload: GapFinderUpdateAnnualFinancialByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnnualFinancial> {
    const annualFinancial = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!annualFinancial) {
      throw new NotFoundException(`GapFinderAnnualFinancial with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, annualFinancial);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
