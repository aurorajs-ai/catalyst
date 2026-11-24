/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremShipment } from '@api/graphql.js';
import { LacremFindShipmentByIdService } from '@app/lacrem/shipment/application/find/lacrem-find-shipment-by-id.service.js';
import { LacremShipmentFieldSchema } from '@app/lacrem/shipment/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class LacremFindShipmentByIdHandler {
  constructor(private readonly findByIdService: LacremFindShipmentByIdService) {}

  @Format(LacremShipmentFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LacremShipment> {
    const shipment = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!shipment) {
      throw new NotFoundException(`LacremShipment with id: ${id}, not found`);
    }

    return shipment;
  }
}
