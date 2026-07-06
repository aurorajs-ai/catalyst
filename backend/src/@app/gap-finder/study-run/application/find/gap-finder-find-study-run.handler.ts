/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun } from '@api/graphql';
import { GapFinderFindStudyRunService } from '@app/gap-finder/study-run';
import { GapFinderStudyRunFieldSchema } from '@app/gap-finder/study-run/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindStudyRunHandler {
  constructor(private readonly findService: GapFinderFindStudyRunService) {}

  @Format(GapFinderStudyRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudyRun> {
    const studyRun = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!studyRun) {
      throw new NotFoundException(`GapFinderStudyRun not found`);
    }

    return studyRun;
  }
}
