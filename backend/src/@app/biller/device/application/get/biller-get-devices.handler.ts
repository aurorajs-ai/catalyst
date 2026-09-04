/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice } from '@api/graphql';
import { BillerGetDevicesService } from '@app/biller/device/application/get/biller-get-devices.service';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetDevicesHandler {
  constructor(private readonly getService: BillerGetDevicesService) {}

  @Format(BillerDeviceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerDevice[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
