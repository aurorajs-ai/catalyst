/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderCreateIngestionQuarantineInput } from '@api/graphql';
import { GapFinderCreateIngestionQuarantinesService } from '@app/gap-finder/ingestion-quarantine';
import { GapFinderIngestionQuarantineFieldSchema } from '@app/gap-finder/ingestion-quarantine/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateIngestionQuarantinesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateIngestionQuarantinesService,
  ) {}

  @EmitEvent('gapFinder.ingestionQuarantine.created', { returnInputPayload: true })
  @ApplySchema(GapFinderIngestionQuarantineFieldSchema)
  async main(
    payload: GapFinderCreateIngestionQuarantineInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
