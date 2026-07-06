/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderCreateDecisionInput } from '@api/graphql';
import { GapFinderDrizzleDecisionRepository } from '@app/gap-finder/decision';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateDecisionService {
  constructor(private readonly repository: GapFinderDrizzleDecisionRepository) {}

  async main(payload: GapFinderCreateDecisionInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
