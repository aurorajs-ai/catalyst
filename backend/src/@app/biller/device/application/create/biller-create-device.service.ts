/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerCreateDeviceInput } from '@api/graphql';
import { BillerDrizzleDeviceRepository } from '@app/biller/device/infrastructure/drizzle/biller-drizzle-device.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerCreateDeviceService {
  constructor(private readonly repository: BillerDrizzleDeviceRepository) {}

  async main(payload: BillerCreateDeviceInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
