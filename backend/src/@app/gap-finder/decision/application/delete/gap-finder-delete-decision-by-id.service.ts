/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDrizzleDecisionRepository } from '@app/gap-finder/decision';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteDecisionByIdService {
  constructor(private readonly repository: GapFinderDrizzleDecisionRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const decision = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(decision.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
