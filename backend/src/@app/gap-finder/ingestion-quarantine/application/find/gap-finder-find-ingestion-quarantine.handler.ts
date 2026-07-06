/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderIngestionQuarantine } from '@api/graphql';
import { GapFinderFindIngestionQuarantineService } from '@app/gap-finder/ingestion-quarantine';
import { GapFinderIngestionQuarantineFieldSchema } from '@app/gap-finder/ingestion-quarantine/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindIngestionQuarantineHandler {
  constructor(private readonly findService: GapFinderFindIngestionQuarantineService) {}

  @Format(GapFinderIngestionQuarantineFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderIngestionQuarantine> {
    const ingestionQuarantine = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!ingestionQuarantine) {
      throw new NotFoundException(`GapFinderIngestionQuarantine not found`);
    }

    return ingestionQuarantine;
  }
}
