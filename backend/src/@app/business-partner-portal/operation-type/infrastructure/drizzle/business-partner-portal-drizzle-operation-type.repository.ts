/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateOperationTypeInput,
  BusinessPartnerPortalOperationType,
  BusinessPartnerPortalUpdateOperationTypeByIdInput,
  BusinessPartnerPortalUpdateOperationTypesInput,
} from '@api/graphql.js';
import { businessPartnerPortalOperationTypeTable } from '@app/business-partner-portal/operation-type/infrastructure/drizzle/business-partner-portal-drizzle-operation-type.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleOperationTypeRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalOperationTypeTable.$inferSelect,
  BusinessPartnerPortalOperationType,
  BusinessPartnerPortalCreateOperationTypeInput,
  BusinessPartnerPortalUpdateOperationTypeByIdInput,
  BusinessPartnerPortalUpdateOperationTypesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalOperationTypeTable;
    this.queryKey = 'businessPartnerPortalOperationType';
    this.aggregateName = 'BusinessPartnerPortalOperationType';
  }
}
