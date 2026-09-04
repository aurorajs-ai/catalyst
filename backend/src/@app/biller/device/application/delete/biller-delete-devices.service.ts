/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDrizzleDeviceRepository } from '@app/biller/device/infrastructure/drizzle/biller-drizzle-device.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteDevicesService {
  constructor(private readonly repository: BillerDrizzleDeviceRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const devices = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (devices.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
