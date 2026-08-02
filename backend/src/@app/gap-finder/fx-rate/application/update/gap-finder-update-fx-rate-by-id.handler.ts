/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate, GapFinderUpdateFxRateByIdInput } from '@api/graphql';
import {
  GapFinderFindFxRateByIdService,
  GapFinderUpdateFxRateByIdService,
} from '@app/gap-finder/fx-rate';
import { GapFinderFxRateFieldSchema } from '@app/gap-finder/fx-rate/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateFxRateByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateFxRateByIdService,
    private readonly findByIdService: GapFinderFindFxRateByIdService,
  ) {}

  @EmitEvent('gapFinder.fxRate.updated')
  @ApplySchema(GapFinderFxRateFieldSchema)
  async main(
    payload: GapFinderUpdateFxRateByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderFxRate> {
    const fxRate = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!fxRate) {
      throw new NotFoundException(`GapFinderFxRate with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, fxRate);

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
