/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderCreateIngestionQuarantineInput,
  GapFinderIngestionQuarantine,
} from '@api/graphql';
import {
  GapFinderCreateIngestionQuarantineService,
  GapFinderFindIngestionQuarantineByIdService,
} from '@app/gap-finder/ingestion-quarantine';
import { GapFinderIngestionQuarantineFieldSchema } from '@app/gap-finder/ingestion-quarantine/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateIngestionQuarantineHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateIngestionQuarantineService,
    private readonly findByIdService: GapFinderFindIngestionQuarantineByIdService,
  ) {}

  @EmitEvent('gapFinder.ingestionQuarantine.created')
  @ApplySchema(GapFinderIngestionQuarantineFieldSchema)
  async main(
    payload: GapFinderCreateIngestionQuarantineInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderIngestionQuarantine> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
