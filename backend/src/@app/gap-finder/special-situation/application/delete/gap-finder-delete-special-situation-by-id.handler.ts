/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation } from '@api/graphql';
import {
  GapFinderDeleteSpecialSituationByIdService,
  GapFinderFindSpecialSituationByIdService,
} from '@app/gap-finder/special-situation';
import { GapFinderSpecialSituationFieldSchema } from '@app/gap-finder/special-situation/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteSpecialSituationByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteSpecialSituationByIdService,
    private readonly findByIdService: GapFinderFindSpecialSituationByIdService,
  ) {}

  @EmitEvent('gapFinder.specialSituation.deleted')
  @Format(GapFinderSpecialSituationFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSpecialSituation> {
    const specialSituation = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!specialSituation) {
      throw new NotFoundException(`GapFinderSpecialSituation with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return specialSituation;
  }
}
