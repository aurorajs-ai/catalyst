/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderUpdateStudyRunsInput } from '@api/graphql';
import { GapFinderDrizzleStudyRunRepository } from '@app/gap-finder/study-run';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateStudyRunsService {
  constructor(private readonly repository: GapFinderDrizzleStudyRunRepository) {}

  async main(
    payload: GapFinderUpdateStudyRunsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
