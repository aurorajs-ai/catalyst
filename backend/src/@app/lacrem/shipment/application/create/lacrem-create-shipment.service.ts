/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremCreateShipmentInput } from '@api/graphql.js';
import { LacremDrizzleShipmentRepository } from '@app/lacrem/shipment/infrastructure/drizzle/lacrem-drizzle-shipment.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LacremCreateShipmentService {
  constructor(private readonly repository: LacremDrizzleShipmentRepository) {}

  async main(payload: LacremCreateShipmentInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
