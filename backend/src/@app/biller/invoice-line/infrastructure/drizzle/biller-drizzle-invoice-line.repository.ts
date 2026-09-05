/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import {
  BillerCreateInvoiceLineInput,
  BillerInvoiceLine,
  BillerUpdateInvoiceLineByIdInput,
  BillerUpdateInvoiceLinesInput,
} from '@api/graphql';
import { billerInvoiceLineTable } from '@app/biller/invoice-line/infrastructure/drizzle/biller-drizzle-invoice-line.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleInvoiceLineRepository extends DrizzleCatalystRepository<
  typeof billerInvoiceLineTable.$inferSelect,
  BillerInvoiceLine,
  BillerCreateInvoiceLineInput,
  BillerUpdateInvoiceLineByIdInput,
  BillerUpdateInvoiceLinesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerInvoiceLineTable;
    this.queryKey = 'billerInvoiceLine';
    this.aggregateName = 'BillerInvoiceLine';
  }
}
