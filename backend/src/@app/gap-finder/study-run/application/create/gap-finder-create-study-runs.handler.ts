/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderCreateStudyRunInput } from '@api/graphql';
import { GapFinderCreateStudyRunsService } from '@app/gap-finder/study-run';
import { GapFinderStudyRunFieldSchema } from '@app/gap-finder/study-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateStudyRunsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateStudyRunsService,
  ) {}

  @EmitEvent('gapFinder.studyRun.created', { returnInputPayload: true })
  @ApplySchema(GapFinderStudyRunFieldSchema)
  async main(payload: GapFinderCreateStudyRunInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
