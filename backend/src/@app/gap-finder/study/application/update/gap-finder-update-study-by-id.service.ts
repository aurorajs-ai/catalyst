/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderUpdateStudyByIdInput } from '@api/graphql';
import { GapFinderDrizzleStudyRepository } from '@app/gap-finder/study';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateStudyByIdService {
  constructor(private readonly repository: GapFinderDrizzleStudyRepository) {}

  async main(
    payload: GapFinderUpdateStudyByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
