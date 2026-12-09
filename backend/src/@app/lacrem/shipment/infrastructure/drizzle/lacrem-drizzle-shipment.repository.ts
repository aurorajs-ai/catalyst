/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import {
  LacremCreateShipmentInput,
  LacremShipment,
  LacremUpdateShipmentByIdInput,
  LacremUpdateShipmentsInput,
} from '@api/graphql.js';
import { lacremShipmentTable } from '@app/lacrem/shipment/infrastructure/drizzle/lacrem-drizzle-shipment.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class LacremDrizzleShipmentRepository extends DrizzleCatalystRepository<
  typeof lacremShipmentTable.$inferSelect,
  LacremShipment,
  LacremCreateShipmentInput,
  LacremUpdateShipmentByIdInput,
  LacremUpdateShipmentsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = lacremShipmentTable;
    this.queryKey = 'lacremShipment';
    this.aggregateName = 'LacremShipment';
  }
}
