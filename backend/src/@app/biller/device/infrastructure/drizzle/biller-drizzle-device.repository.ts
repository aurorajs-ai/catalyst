/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import {
  BillerCreateDeviceInput,
  BillerDevice,
  BillerUpdateDeviceByIdInput,
  BillerUpdateDevicesInput,
} from '@api/graphql';
import { billerDeviceTable } from '@app/biller/device/infrastructure/drizzle/biller-drizzle-device.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleDeviceRepository extends DrizzleCatalystRepository<
  typeof billerDeviceTable.$inferSelect,
  BillerDevice,
  BillerCreateDeviceInput,
  BillerUpdateDeviceByIdInput,
  BillerUpdateDevicesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerDeviceTable;
    this.queryKey = 'billerDevice';
    this.aggregateName = 'BillerDevice';
  }
}
