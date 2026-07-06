/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate } from '@api/graphql';
import { GapFinderFindFxRateByIdService } from '@app/gap-finder/fx-rate';
import { GapFinderFxRateFieldSchema } from '@app/gap-finder/fx-rate/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindFxRateByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindFxRateByIdService) {}

  @Format(GapFinderFxRateFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderFxRate> {
    const fxRate = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!fxRate) {
      throw new NotFoundException(`GapFinderFxRate with id: ${id}, not found`);
    }

    return fxRate;
  }
}
