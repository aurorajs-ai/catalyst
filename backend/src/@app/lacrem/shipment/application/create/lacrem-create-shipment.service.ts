/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremCreateShipmentInput } from '@api/graphql';
import { LacremSequelizeShipmentRepository } from '@app/lacrem/shipment';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LacremCreateShipmentService {
  constructor(private readonly repository: LacremSequelizeShipmentRepository) {}

  async main(payload: LacremCreateShipmentInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
