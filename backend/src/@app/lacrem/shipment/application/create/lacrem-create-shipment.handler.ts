/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremCreateShipmentInput, LacremShipment } from '@api/graphql.js';
import { LacremCreateShipmentService } from '@app/lacrem/shipment/application/create/lacrem-create-shipment.service.js';
import { LacremFindShipmentByIdService } from '@app/lacrem/shipment/application/find/lacrem-find-shipment-by-id.service.js';
import { LacremShipmentFieldSchema } from '@app/lacrem/shipment/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class LacremCreateShipmentHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: LacremCreateShipmentService,
    private readonly findByIdService: LacremFindShipmentByIdService,
  ) {}

  @EmitEvent('lacrem.shipment.created')
  @ApplySchema({ schema: LacremShipmentFieldSchema, operation: 'create' })
  async main(
    payload: LacremCreateShipmentInput,
    handlerMeta?: HandlerMeta,
  ): Promise<LacremShipment> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
