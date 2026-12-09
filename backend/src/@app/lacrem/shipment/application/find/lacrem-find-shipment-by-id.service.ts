/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremShipment } from '@api/graphql.js';
import { LacremDrizzleShipmentRepository } from '@app/lacrem/shipment/infrastructure/drizzle/lacrem-drizzle-shipment.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LacremFindShipmentByIdService {
  constructor(private readonly repository: LacremDrizzleShipmentRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LacremShipment> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
