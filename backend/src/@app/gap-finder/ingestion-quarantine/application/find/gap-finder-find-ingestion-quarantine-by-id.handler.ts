/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderIngestionQuarantine } from '@api/graphql';
import { GapFinderFindIngestionQuarantineByIdService } from '@app/gap-finder/ingestion-quarantine';
import { GapFinderIngestionQuarantineFieldSchema } from '@app/gap-finder/ingestion-quarantine/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindIngestionQuarantineByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindIngestionQuarantineByIdService) {}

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

    return ingestionQuarantine;
  }
}
