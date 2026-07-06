/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPosition } from '@api/graphql';
import { GapFinderFindPositionByIdService } from '@app/gap-finder/position';
import { GapFinderPositionFieldSchema } from '@app/gap-finder/position/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindPositionByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindPositionByIdService) {}

  @Format(GapFinderPositionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPosition> {
    const position = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!position) {
      throw new NotFoundException(`GapFinderPosition with id: ${id}, not found`);
    }

    return position;
  }
}
