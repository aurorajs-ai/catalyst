/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import {
  FiscalCreatePositionInput,
  FiscalPosition,
  FiscalUpdatePositionByIdInput,
  FiscalUpdatePositionsInput,
} from '@api/graphql.js';
import { fiscalPositionTable } from '@app/fiscal/position/infrastructure/drizzle/fiscal-drizzle-position.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FiscalDrizzlePositionRepository extends DrizzleCatalystRepository<
  typeof fiscalPositionTable.$inferSelect,
  FiscalPosition,
  FiscalCreatePositionInput,
  FiscalUpdatePositionByIdInput,
  FiscalUpdatePositionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fiscalPositionTable;
    this.queryKey = 'fiscalPosition';
    this.aggregateName = 'FiscalPosition';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
