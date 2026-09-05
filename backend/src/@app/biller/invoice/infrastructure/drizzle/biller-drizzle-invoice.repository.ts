/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import {
  BillerCreateInvoiceInput,
  BillerInvoice,
  BillerUpdateInvoiceByIdInput,
  BillerUpdateInvoicesInput,
} from '@api/graphql';
import { billerInvoiceTable } from '@app/biller/invoice/infrastructure/drizzle/biller-drizzle-invoice.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleInvoiceRepository extends DrizzleCatalystRepository<
  typeof billerInvoiceTable.$inferSelect,
  BillerInvoice,
  BillerCreateInvoiceInput,
  BillerUpdateInvoiceByIdInput,
  BillerUpdateInvoicesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerInvoiceTable;
    this.queryKey = 'billerInvoice';
    this.aggregateName = 'BillerInvoice';
  }
}
