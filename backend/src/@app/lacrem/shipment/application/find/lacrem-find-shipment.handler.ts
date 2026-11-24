/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremShipment } from '@api/graphql.js';
import { LacremFindShipmentService } from '@app/lacrem/shipment/application/find/lacrem-find-shipment.service.js';
import { LacremShipmentFieldSchema } from '@app/lacrem/shipment/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class LacremFindShipmentHandler {
  constructor(private readonly findService: LacremFindShipmentService) {}

  @Format(LacremShipmentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LacremShipment> {
    const shipment = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!shipment) {
      throw new NotFoundException(`LacremShipment not found`);
    }

    return shipment;
  }
}
