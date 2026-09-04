/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import {
  BillerCreateServiceInput,
  BillerService,
  BillerUpdateServiceByIdInput,
  BillerUpdateServicesInput,
} from '@api/graphql';
import { billerServiceTable } from '@app/biller/service/infrastructure/drizzle/biller-drizzle-service.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleServiceRepository extends DrizzleCatalystRepository<
  typeof billerServiceTable.$inferSelect,
  BillerService,
  BillerCreateServiceInput,
  BillerUpdateServiceByIdInput,
  BillerUpdateServicesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerServiceTable;
    this.queryKey = 'billerService';
    this.aggregateName = 'BillerService';
  }
}
