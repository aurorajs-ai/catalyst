/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderDrizzleIngestionQuarantineRepository } from '@app/gap-finder/ingestion-quarantine';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteIngestionQuarantineByIdService {
  constructor(private readonly repository: GapFinderDrizzleIngestionQuarantineRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const ingestionQuarantine = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(ingestionQuarantine.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
