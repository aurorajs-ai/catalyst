/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice, BillerUpdateDevicesInput } from '@api/graphql';
import { BillerGetDevicesService } from '@app/biller/device/application/get/biller-get-devices.service';
import { BillerUpdateDevicesService } from '@app/biller/device/application/update/biller-update-devices.service';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateDevicesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateDevicesService,
    private readonly getService: BillerGetDevicesService,
  ) {}

  @EmitEvent('biller.device.updated')
  @ApplySchema({ schema: BillerDeviceFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateDevicesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerDevice[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
