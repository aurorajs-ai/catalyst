/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxFiscalPositionInput,
  BusinessPartnerPortalTaxFiscalPosition,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsInput,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdInput,
} from '@api/graphql.js';
import { businessPartnerPortalTaxFiscalPositionTable } from '@app/business-partner-portal/tax-fiscal-position/infrastructure/drizzle/business-partner-portal-drizzle-tax-fiscal-position.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleTaxFiscalPositionRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalTaxFiscalPositionTable.$inferSelect,
  BusinessPartnerPortalTaxFiscalPosition,
  BusinessPartnerPortalCreateTaxFiscalPositionInput,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdInput,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalTaxFiscalPositionTable;
    this.queryKey = 'businessPartnerPortalTaxFiscalPosition';
    this.aggregateName = 'BusinessPartnerPortalTaxFiscalPosition';
  }
}
