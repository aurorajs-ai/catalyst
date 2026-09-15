/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerDrizzleChargeRepository } from '@app/biller/charge/infrastructure/drizzle/biller-drizzle-charge.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

import { BillerCreateChargePayload } from '../biller-charge.payload-types';

@Injectable()
export class BillerCreateChargesService {
  constructor(private readonly repository: BillerDrizzleChargeRepository) {}

  async main(payload: BillerCreateChargePayload[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
