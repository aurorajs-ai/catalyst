/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice } from '@api/graphql';
import { BillerDeleteDevicesService } from '@app/biller/device/application/delete/biller-delete-devices.service';
import { BillerGetDevicesService } from '@app/biller/device/application/get/biller-get-devices.service';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteDevicesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteDevicesService,
    private readonly getService: BillerGetDevicesService,
  ) {}

  @EmitEvent('biller.device.deleted')
  @Format(BillerDeviceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerDevice[]> {
    const devices = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return devices;
  }
}
