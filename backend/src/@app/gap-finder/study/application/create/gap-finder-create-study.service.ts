/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderCreateStudyInput } from '@api/graphql';
import { GapFinderDrizzleStudyRepository } from '@app/gap-finder/study';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateStudyService {
  constructor(private readonly repository: GapFinderDrizzleStudyRepository) {}

  async main(payload: GapFinderCreateStudyInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
