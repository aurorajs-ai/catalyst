/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremShipment } from '@api/graphql.js';
import { LacremGetShipmentsService } from '@app/lacrem/shipment/application/get/lacrem-get-shipments.service.js';
import { LacremShipmentFieldSchema } from '@app/lacrem/shipment/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LacremGetShipmentsHandler {
  constructor(private readonly getService: LacremGetShipmentsService) {}

  @Format(LacremShipmentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LacremShipment[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
