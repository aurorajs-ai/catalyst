/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremShipment } from '@api/graphql';
import { LacremFindShipmentService } from '@app/lacrem/shipment';
import { LacremShipmentFieldSchema } from '@app/lacrem/shipment/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
