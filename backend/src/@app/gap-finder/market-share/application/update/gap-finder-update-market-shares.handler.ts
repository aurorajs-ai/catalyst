/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare, GapFinderUpdateMarketSharesInput } from '@api/graphql';
import {
  GapFinderGetMarketSharesService,
  GapFinderUpdateMarketSharesService,
} from '@app/gap-finder/market-share';
import { GapFinderMarketShareFieldSchema } from '@app/gap-finder/market-share/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateMarketSharesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateMarketSharesService,
    private readonly getService: GapFinderGetMarketSharesService,
  ) {}

  @EmitEvent('gapFinder.marketShare.updated')
  @ApplySchema(GapFinderMarketShareFieldSchema)
  async main(
    payload: GapFinderUpdateMarketSharesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderMarketShare[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
