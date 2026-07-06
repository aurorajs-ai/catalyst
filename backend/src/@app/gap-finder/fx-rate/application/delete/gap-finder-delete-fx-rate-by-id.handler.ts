/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate } from '@api/graphql';
import {
  GapFinderDeleteFxRateByIdService,
  GapFinderFindFxRateByIdService,
} from '@app/gap-finder/fx-rate';
import { GapFinderFxRateFieldSchema } from '@app/gap-finder/fx-rate/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteFxRateByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteFxRateByIdService,
    private readonly findByIdService: GapFinderFindFxRateByIdService,
  ) {}

  @EmitEvent('gapFinder.fxRate.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return fxRate;
  }
}
