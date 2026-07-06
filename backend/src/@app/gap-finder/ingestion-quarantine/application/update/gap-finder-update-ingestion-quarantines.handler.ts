/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderIngestionQuarantine,
  GapFinderUpdateIngestionQuarantinesInput,
} from '@api/graphql';
import {
  GapFinderGetIngestionQuarantinesService,
  GapFinderUpdateIngestionQuarantinesService,
} from '@app/gap-finder/ingestion-quarantine';
import { GapFinderIngestionQuarantineFieldSchema } from '@app/gap-finder/ingestion-quarantine/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateIngestionQuarantinesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateIngestionQuarantinesService,
    private readonly getService: GapFinderGetIngestionQuarantinesService,
  ) {}

  @EmitEvent('gapFinder.ingestionQuarantine.updated')
  @ApplySchema(GapFinderIngestionQuarantineFieldSchema)
  async main(
    payload: GapFinderUpdateIngestionQuarantinesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderIngestionQuarantine[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
