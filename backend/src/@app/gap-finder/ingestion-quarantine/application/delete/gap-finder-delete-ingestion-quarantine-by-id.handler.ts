/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderIngestionQuarantine } from '@api/graphql';
import {
  GapFinderDeleteIngestionQuarantineByIdService,
  GapFinderFindIngestionQuarantineByIdService,
} from '@app/gap-finder/ingestion-quarantine';
import { GapFinderIngestionQuarantineFieldSchema } from '@app/gap-finder/ingestion-quarantine/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteIngestionQuarantineByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteIngestionQuarantineByIdService,
    private readonly findByIdService: GapFinderFindIngestionQuarantineByIdService,
  ) {}

  @EmitEvent('gapFinder.ingestionQuarantine.deleted')
  @Format(GapFinderIngestionQuarantineFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderIngestionQuarantine> {
    const ingestionQuarantine = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!ingestionQuarantine) {
      throw new NotFoundException(`GapFinderIngestionQuarantine with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return ingestionQuarantine;
  }
}
