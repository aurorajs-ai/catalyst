/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationDrizzleSapPullRecordRepository } from '@app/sap-integration/sap-pull-record/infrastructure/drizzle/sap-integration-drizzle-sap-pull-record.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationDeleteSapPullRecordByIdService {
  constructor(private readonly repository: SapIntegrationDrizzleSapPullRecordRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const sapPullRecord = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!sapPullRecord) throw new NotFoundException('SapIntegrationSapPullRecord not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
