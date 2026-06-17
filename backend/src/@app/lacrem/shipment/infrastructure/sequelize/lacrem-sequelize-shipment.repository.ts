/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import {
  LacremCreateShipmentInput,
  LacremShipment,
  LacremUpdateShipmentByIdInput,
  LacremUpdateShipmentsInput,
} from '@api/graphql';
import { LacremShipmentModel } from '@app/lacrem/shipment';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class LacremSequelizeShipmentRepository extends SequelizeCatalystRepository<
  LacremShipmentModel,
  LacremShipment,
  LacremCreateShipmentInput,
  LacremUpdateShipmentByIdInput,
  LacremUpdateShipmentsInput
> {
  constructor(
    @InjectModel(LacremShipmentModel)
    public readonly repository: typeof LacremShipmentModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
