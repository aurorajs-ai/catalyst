/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderDrizzleSpecialSituationRepository } from '@app/gap-finder/special-situation';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteSpecialSituationsService {
  constructor(private readonly repository: GapFinderDrizzleSpecialSituationRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const specialSituations = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (specialSituations.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
