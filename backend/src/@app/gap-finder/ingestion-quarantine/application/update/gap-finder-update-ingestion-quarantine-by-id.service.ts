/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderUpdateIngestionQuarantineByIdInput } from '@api/graphql';
import { GapFinderDrizzleIngestionQuarantineRepository } from '@app/gap-finder/ingestion-quarantine';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateIngestionQuarantineByIdService {
  constructor(private readonly repository: GapFinderDrizzleIngestionQuarantineRepository) {}

  async main(
    payload: GapFinderUpdateIngestionQuarantineByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
