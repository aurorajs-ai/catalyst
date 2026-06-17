/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { LacremPaginateShipmentsService } from '@app/lacrem/shipment';
import { LacremShipmentFieldSchema } from '@app/lacrem/shipment/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
