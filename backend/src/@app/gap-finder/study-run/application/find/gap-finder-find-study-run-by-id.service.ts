/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun } from '@api/graphql';
import { GapFinderDrizzleStudyRunRepository } from '@app/gap-finder/study-run';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindStudyRunByIdService {
  constructor(private readonly repository: GapFinderDrizzleStudyRunRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudyRun> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
