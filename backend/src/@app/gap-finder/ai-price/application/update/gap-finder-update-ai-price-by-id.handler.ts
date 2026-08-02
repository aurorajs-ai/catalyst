/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice, GapFinderUpdateAiPriceByIdInput } from '@api/graphql';
import {
  GapFinderFindAiPriceByIdService,
  GapFinderUpdateAiPriceByIdService,
} from '@app/gap-finder/ai-price';
import { GapFinderAiPriceFieldSchema } from '@app/gap-finder/ai-price/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateAiPriceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateAiPriceByIdService,
    private readonly findByIdService: GapFinderFindAiPriceByIdService,
  ) {}

  @EmitEvent('gapFinder.aiPrice.updated')
  @ApplySchema(GapFinderAiPriceFieldSchema)
  async main(
    payload: GapFinderUpdateAiPriceByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiPrice> {
    const aiPrice = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!aiPrice) {
      throw new NotFoundException(`GapFinderAiPrice with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, aiPrice);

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
