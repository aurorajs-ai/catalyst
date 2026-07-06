/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderUpdatePositionsInput } from '@api/graphql';
import { GapFinderDrizzlePositionRepository } from '@app/gap-finder/position';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdatePositionsService {
  constructor(private readonly repository: GapFinderDrizzlePositionRepository) {}

  async main(
    payload: GapFinderUpdatePositionsInput,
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
