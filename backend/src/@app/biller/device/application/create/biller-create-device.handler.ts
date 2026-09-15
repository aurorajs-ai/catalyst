/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerCreateDeviceInput, BillerDevice } from '@api/graphql';
import { BillerCreateDeviceService } from '@app/biller/device/application/create/biller-create-device.service';
import { BillerFindDeviceByIdService } from '@app/biller/device/application/find/biller-find-device-by-id.service';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateDeviceHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateDeviceService,
    private readonly findByIdService: BillerFindDeviceByIdService,
  ) {}

  @EmitEvent('biller.device.created')
  @ApplySchema({ schema: BillerDeviceFieldSchema, operation: 'create' })
  async main(payload: BillerCreateDeviceInput, handlerMeta?: HandlerMeta): Promise<BillerDevice> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
