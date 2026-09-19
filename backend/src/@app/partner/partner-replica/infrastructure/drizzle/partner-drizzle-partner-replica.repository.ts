/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import {
  PartnerCreatePartnerReplicaInput,
  PartnerPartnerReplica,
  PartnerUpdatePartnerReplicaByIdInput,
  PartnerUpdatePartnerReplicasInput,
} from '@api/graphql.js';
import { partnerPartnerReplicaTable } from '@app/partner/partner-replica/infrastructure/drizzle/partner-drizzle-partner-replica.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class PartnerDrizzlePartnerReplicaRepository extends DrizzleCatalystRepository<
  typeof partnerPartnerReplicaTable.$inferSelect,
  PartnerPartnerReplica,
  PartnerCreatePartnerReplicaInput,
  PartnerUpdatePartnerReplicaByIdInput,
  PartnerUpdatePartnerReplicasInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = partnerPartnerReplicaTable;
    this.queryKey = 'partnerPartnerReplica';
    this.aggregateName = 'PartnerPartnerReplica';
  }
}
