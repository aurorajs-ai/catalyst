/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice } from '@api/graphql';
import { BillerDeleteDeviceByIdService } from '@app/biller/device/application/delete/biller-delete-device-by-id.service';
import { BillerFindDeviceByIdService } from '@app/biller/device/application/find/biller-find-device-by-id.service';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteDeviceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteDeviceByIdService,
    private readonly findByIdService: BillerFindDeviceByIdService,
  ) {}

  @EmitEvent('biller.device.deleted')
  @Format(BillerDeviceFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerDevice> {
    const device = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!device) {
      throw new NotFoundException(`BillerDevice with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return device;
  }
}
