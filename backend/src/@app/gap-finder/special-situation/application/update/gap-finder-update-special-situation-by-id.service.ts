/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderUpdateSpecialSituationByIdInput } from '@api/graphql';
import { GapFinderDrizzleSpecialSituationRepository } from '@app/gap-finder/special-situation';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateSpecialSituationByIdService {
  constructor(private readonly repository: GapFinderDrizzleSpecialSituationRepository) {}

  async main(
    payload: GapFinderUpdateSpecialSituationByIdInput,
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
