/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderDrizzleStudyRepository } from '@app/gap-finder/study';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteStudyByIdService {
  constructor(private readonly repository: GapFinderDrizzleStudyRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const study = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(study.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
