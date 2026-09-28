/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateFiscalPositionInput,
  BusinessPartnerPortalFiscalPosition,
  BusinessPartnerPortalUpdateFiscalPositionByIdInput,
  BusinessPartnerPortalUpdateFiscalPositionsInput,
} from '@api/graphql.js';
import { businessPartnerPortalFiscalPositionTable } from '@app/business-partner-portal/fiscal-position/infrastructure/drizzle/business-partner-portal-drizzle-fiscal-position.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleFiscalPositionRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalFiscalPositionTable.$inferSelect,
  BusinessPartnerPortalFiscalPosition,
  BusinessPartnerPortalCreateFiscalPositionInput,
  BusinessPartnerPortalUpdateFiscalPositionByIdInput,
  BusinessPartnerPortalUpdateFiscalPositionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalFiscalPositionTable;
    this.queryKey = 'businessPartnerPortalFiscalPosition';
    this.aggregateName = 'BusinessPartnerPortalFiscalPosition';
  }
}
