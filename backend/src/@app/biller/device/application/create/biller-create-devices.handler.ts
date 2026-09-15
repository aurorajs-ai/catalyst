/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerCreateDeviceInput } from '@api/graphql';
import { BillerCreateDevicesService } from '@app/biller/device/application/create/biller-create-devices.service';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateDevicesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateDevicesService,
  ) {}

  @EmitEvent('biller.device.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerDeviceFieldSchema, operation: 'create' })
  async main(payload: BillerCreateDeviceInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
