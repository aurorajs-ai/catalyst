/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderUpdateSpecialSituationsInput } from '@api/graphql';
import { GapFinderDrizzleSpecialSituationRepository } from '@app/gap-finder/special-situation';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateSpecialSituationsService {
  constructor(private readonly repository: GapFinderDrizzleSpecialSituationRepository) {}

  async main(
    payload: GapFinderUpdateSpecialSituationsInput,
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
