/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import {
  AuditingCreateHttpCommunicationInput,
  AuditingHttpCommunication,
  AuditingUpdateHttpCommunicationByIdInput,
  AuditingUpdateHttpCommunicationsInput,
} from '@api/graphql.js';
import { auditingHttpCommunicationTable } from '@app/auditing/http-communication/infrastructure/drizzle/auditing-drizzle-http-communication.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AuditingDrizzleHttpCommunicationRepository extends DrizzleCatalystRepository<
  typeof auditingHttpCommunicationTable.$inferSelect,
  AuditingHttpCommunication,
  AuditingCreateHttpCommunicationInput,
  AuditingUpdateHttpCommunicationByIdInput,
  AuditingUpdateHttpCommunicationsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = auditingHttpCommunicationTable;
    this.queryKey = 'auditingHttpCommunication';
    this.aggregateName = 'AuditingHttpCommunication';
  }
}
