/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderUpdateStudiesInput } from '@api/graphql';
import { GapFinderDrizzleStudyRepository } from '@app/gap-finder/study';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateStudiesService {
  constructor(private readonly repository: GapFinderDrizzleStudyRepository) {}

  async main(
    payload: GapFinderUpdateStudiesInput,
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
