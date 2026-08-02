/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation, GapFinderUpdateSpecialSituationByIdInput } from '@api/graphql';
import {
  GapFinderFindSpecialSituationByIdService,
  GapFinderUpdateSpecialSituationByIdService,
} from '@app/gap-finder/special-situation';
import { GapFinderSpecialSituationFieldSchema } from '@app/gap-finder/special-situation/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateSpecialSituationByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateSpecialSituationByIdService,
    private readonly findByIdService: GapFinderFindSpecialSituationByIdService,
  ) {}

  @EmitEvent('gapFinder.specialSituation.updated')
  @ApplySchema(GapFinderSpecialSituationFieldSchema)
  async main(
    payload: GapFinderUpdateSpecialSituationByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSpecialSituation> {
    const specialSituation = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!specialSituation) {
      throw new NotFoundException(`GapFinderSpecialSituation with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, specialSituation);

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
