/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDrizzleDeviceRepository } from '@app/biller/device/infrastructure/drizzle/biller-drizzle-device.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteDeviceByIdService {
  constructor(private readonly repository: BillerDrizzleDeviceRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const device = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(device.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
