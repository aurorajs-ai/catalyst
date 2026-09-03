/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice } from '@api/graphql';
import { BillerDrizzleDeviceRepository } from '@app/biller/device/infrastructure/drizzle/biller-drizzle-device.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindDeviceService {
  constructor(private readonly repository: BillerDrizzleDeviceRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerDevice> {
    const device = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return device;
  }
}
