/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun, GapFinderUpdateStudyRunsInput } from '@api/graphql';
import {
  GapFinderGetStudyRunsService,
  GapFinderUpdateStudyRunsService,
} from '@app/gap-finder/study-run';
import { GapFinderStudyRunFieldSchema } from '@app/gap-finder/study-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateStudyRunsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateStudyRunsService,
    private readonly getService: GapFinderGetStudyRunsService,
  ) {}

  @EmitEvent('gapFinder.studyRun.updated')
  @ApplySchema(GapFinderStudyRunFieldSchema)
  async main(
    payload: GapFinderUpdateStudyRunsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudyRun[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
