/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderDrizzleStudyRunRepository } from '@app/gap-finder/study-run';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteStudyRunByIdService {
  constructor(private readonly repository: GapFinderDrizzleStudyRunRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const studyRun = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(studyRun.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
