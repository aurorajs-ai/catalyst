/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerDrizzleChargeRepository } from '@app/biller/charge/infrastructure/drizzle/biller-drizzle-charge.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

import { BillerUpdateChargeByIdPayload } from '../biller-charge.payload-types';

@Injectable()
export class BillerUpdateChargeByIdService {
  constructor(private readonly repository: BillerDrizzleChargeRepository) {}

  async main(
    payload: BillerUpdateChargeByIdPayload,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
