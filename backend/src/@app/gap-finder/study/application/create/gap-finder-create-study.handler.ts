/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderCreateStudyInput, GapFinderStudy } from '@api/graphql';
import { GapFinderCreateStudyService, GapFinderFindStudyByIdService } from '@app/gap-finder/study';
import { GapFinderStudyFieldSchema } from '@app/gap-finder/study/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateStudyHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateStudyService,
    private readonly findByIdService: GapFinderFindStudyByIdService,
  ) {}

  @EmitEvent('gapFinder.study.created')
  @ApplySchema(GapFinderStudyFieldSchema)
  async main(
    payload: GapFinderCreateStudyInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudy> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
