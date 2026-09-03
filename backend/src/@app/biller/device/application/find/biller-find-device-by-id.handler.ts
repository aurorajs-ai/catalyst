/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice } from '@api/graphql';
import { BillerFindDeviceByIdService } from '@app/biller/device/application/find/biller-find-device-by-id.service';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindDeviceByIdHandler {
  constructor(private readonly findByIdService: BillerFindDeviceByIdService) {}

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

    return device;
  }
}
