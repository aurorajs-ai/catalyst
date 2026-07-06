/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPosition } from '@api/graphql';
import { GapFinderFindPositionService } from '@app/gap-finder/position';
import { GapFinderPositionFieldSchema } from '@app/gap-finder/position/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindPositionHandler {
  constructor(private readonly findService: GapFinderFindPositionService) {}

  @Format(GapFinderPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPosition> {
    const position = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!position) {
      throw new NotFoundException(`GapFinderPosition not found`);
    }

    return position;
  }
}
