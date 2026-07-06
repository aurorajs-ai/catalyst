/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPosition } from '@api/graphql';
import { GapFinderDrizzlePositionRepository } from '@app/gap-finder/position';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindPositionByIdService {
  constructor(private readonly repository: GapFinderDrizzlePositionRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPosition> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
