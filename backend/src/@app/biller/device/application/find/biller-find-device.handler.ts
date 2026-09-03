/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice } from '@api/graphql';
import { BillerFindDeviceService } from '@app/biller/device/application/find/biller-find-device.service';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindDeviceHandler {
  constructor(private readonly findService: BillerFindDeviceService) {}

  @Format(BillerDeviceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerDevice> {
    const device = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!device) {
      throw new NotFoundException(`BillerDevice not found`);
    }

    return device;
  }
}
