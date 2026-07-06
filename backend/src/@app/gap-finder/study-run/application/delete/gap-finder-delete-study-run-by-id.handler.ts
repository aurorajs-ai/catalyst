/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun } from '@api/graphql';
import {
  GapFinderDeleteStudyRunByIdService,
  GapFinderFindStudyRunByIdService,
} from '@app/gap-finder/study-run';
import { GapFinderStudyRunFieldSchema } from '@app/gap-finder/study-run/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteStudyRunByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteStudyRunByIdService,
    private readonly findByIdService: GapFinderFindStudyRunByIdService,
  ) {}

  @EmitEvent('gapFinder.studyRun.deleted')
  @Format(GapFinderStudyRunFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudyRun> {
    const studyRun = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!studyRun) {
      throw new NotFoundException(`GapFinderStudyRun with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return studyRun;
  }
}
