/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremShipment } from '@api/graphql';
import { LacremGetShipmentsService } from '@app/lacrem/shipment';
import { LacremShipmentFieldSchema } from '@app/lacrem/shipment/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
