/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { LacremPaginateShipmentsService } from '@app/lacrem/shipment/application/paginate/lacrem-paginate-shipments.service.js';
import { LacremShipmentFieldSchema } from '@app/lacrem/shipment/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LacremPaginateShipmentsHandler {
  constructor(private readonly paginateService: LacremPaginateShipmentsService) {}

  @Format(LacremShipmentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
