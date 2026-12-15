/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import {
  FiscalCreateTaxPositionInput,
  FiscalTaxPosition,
  FiscalUpdateTaxesPositionsInput,
  FiscalUpdateTaxPositionByIdInput,
} from '@api/graphql.js';
import { fiscalTaxPositionTable } from '@app/fiscal/tax-position/infrastructure/drizzle/fiscal-drizzle-tax-position.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FiscalDrizzleTaxPositionRepository extends DrizzleCatalystRepository<
  typeof fiscalTaxPositionTable.$inferSelect,
  FiscalTaxPosition,
  FiscalCreateTaxPositionInput,
  FiscalUpdateTaxPositionByIdInput,
  FiscalUpdateTaxesPositionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fiscalTaxPositionTable;
    this.queryKey = 'fiscalTaxPosition';
    this.aggregateName = 'FiscalTaxPosition';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
