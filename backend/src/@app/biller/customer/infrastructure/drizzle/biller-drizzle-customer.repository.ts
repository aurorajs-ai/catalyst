/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import {
  BillerCreateCustomerInput,
  BillerCustomer,
  BillerUpdateCustomerByIdInput,
  BillerUpdateCustomersInput,
} from '@api/graphql';
import { billerCustomerTable } from '@app/biller/customer/infrastructure/drizzle/biller-drizzle-customer.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleCustomerRepository extends DrizzleCatalystRepository<
  typeof billerCustomerTable.$inferSelect,
  BillerCustomer,
  BillerCreateCustomerInput,
  BillerUpdateCustomerByIdInput,
  BillerUpdateCustomersInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerCustomerTable;
    this.queryKey = 'billerCustomer';
    this.aggregateName = 'BillerCustomer';
  }
}
