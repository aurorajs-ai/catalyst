/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import {
  FiscalCreateTaxGroupInput,
  FiscalTaxGroup,
  FiscalUpdateTaxGroupByIdInput,
  FiscalUpdateTaxGroupsInput,
} from '@api/graphql.js';
import { fiscalTaxGroupTable } from '@app/fiscal/tax-group/infrastructure/drizzle/fiscal-drizzle-tax-group.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FiscalDrizzleTaxGroupRepository extends DrizzleCatalystRepository<
  typeof fiscalTaxGroupTable.$inferSelect,
  FiscalTaxGroup,
  FiscalCreateTaxGroupInput,
  FiscalUpdateTaxGroupByIdInput,
  FiscalUpdateTaxGroupsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fiscalTaxGroupTable;
    this.queryKey = 'fiscalTaxGroup';
    this.aggregateName = 'FiscalTaxGroup';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
