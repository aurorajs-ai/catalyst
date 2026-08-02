/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPrice, GapFinderUpdateHistoricalPriceByIdInput } from '@api/graphql';
import {
  GapFinderFindHistoricalPriceByIdService,
  GapFinderUpdateHistoricalPriceByIdService,
} from '@app/gap-finder/historical-price';
import { GapFinderHistoricalPriceFieldSchema } from '@app/gap-finder/historical-price/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateHistoricalPriceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateHistoricalPriceByIdService,
    private readonly findByIdService: GapFinderFindHistoricalPriceByIdService,
  ) {}

  @EmitEvent('gapFinder.historicalPrice.updated')
  @ApplySchema(GapFinderHistoricalPriceFieldSchema)
  async main(
    payload: GapFinderUpdateHistoricalPriceByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderHistoricalPrice> {
    const historicalPrice = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!historicalPrice) {
      throw new NotFoundException(`GapFinderHistoricalPrice with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, historicalPrice);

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
