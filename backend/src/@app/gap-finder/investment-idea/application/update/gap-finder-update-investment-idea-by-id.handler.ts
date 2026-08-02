/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea, GapFinderUpdateInvestmentIdeaByIdInput } from '@api/graphql';
import {
  GapFinderFindInvestmentIdeaByIdService,
  GapFinderUpdateInvestmentIdeaByIdService,
} from '@app/gap-finder/investment-idea';
import { GapFinderInvestmentIdeaFieldSchema } from '@app/gap-finder/investment-idea/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateInvestmentIdeaByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateInvestmentIdeaByIdService,
    private readonly findByIdService: GapFinderFindInvestmentIdeaByIdService,
  ) {}

  @EmitEvent('gapFinder.investmentIdea.updated')
  @ApplySchema(GapFinderInvestmentIdeaFieldSchema)
  async main(
    payload: GapFinderUpdateInvestmentIdeaByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderInvestmentIdea> {
    const investmentIdea = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!investmentIdea) {
      throw new NotFoundException(`GapFinderInvestmentIdea with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, investmentIdea);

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
