/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremShipment } from '@api/graphql';
import { LacremSequelizeShipmentRepository } from '@app/lacrem/shipment';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LacremPaginateShipmentsService {
  constructor(private readonly repository: LacremSequelizeShipmentRepository) {}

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
