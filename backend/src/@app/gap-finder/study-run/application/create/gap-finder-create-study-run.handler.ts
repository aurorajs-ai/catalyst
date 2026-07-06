/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderCreateStudyRunInput, GapFinderStudyRun } from '@api/graphql';
import {
  GapFinderCreateStudyRunService,
  GapFinderFindStudyRunByIdService,
} from '@app/gap-finder/study-run';
import { GapFinderStudyRunFieldSchema } from '@app/gap-finder/study-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateStudyRunHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateStudyRunService,
    private readonly findByIdService: GapFinderFindStudyRunByIdService,
  ) {}

  @EmitEvent('gapFinder.studyRun.created')
  @ApplySchema(GapFinderStudyRunFieldSchema)
  async main(
    payload: GapFinderCreateStudyRunInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudyRun> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
