/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderUpdateIngestionQuarantinesInput } from '@api/graphql';
import { GapFinderDrizzleIngestionQuarantineRepository } from '@app/gap-finder/ingestion-quarantine';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateIngestionQuarantinesService {
  constructor(private readonly repository: GapFinderDrizzleIngestionQuarantineRepository) {}

  async main(
    payload: GapFinderUpdateIngestionQuarantinesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
