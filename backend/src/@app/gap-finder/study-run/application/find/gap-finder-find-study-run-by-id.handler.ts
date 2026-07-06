/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun } from '@api/graphql';
import { GapFinderFindStudyRunByIdService } from '@app/gap-finder/study-run';
import { GapFinderStudyRunFieldSchema } from '@app/gap-finder/study-run/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindStudyRunByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindStudyRunByIdService) {}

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

    return studyRun;
  }
}
