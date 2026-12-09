/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremShipment } from '@api/graphql.js';
import { LacremDrizzleShipmentRepository } from '@app/lacrem/shipment/infrastructure/drizzle/lacrem-drizzle-shipment.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LacremPaginateShipmentsService {
  constructor(private readonly repository: LacremDrizzleShipmentRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<LacremShipment>> {
    return await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
