/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderCreateStudyRunInput } from '@api/graphql';
import { GapFinderDrizzleStudyRunRepository } from '@app/gap-finder/study-run';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateStudyRunsService {
  constructor(private readonly repository: GapFinderDrizzleStudyRunRepository) {}

  async main(payload: GapFinderCreateStudyRunInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
