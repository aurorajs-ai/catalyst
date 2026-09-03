/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge } from '@api/graphql';
import { BillerDrizzleChargeRepository } from '@app/biller/charge/infrastructure/drizzle/biller-drizzle-charge.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindChargeByIdService {
  constructor(private readonly repository: BillerDrizzleChargeRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCharge> {
    const charge = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return charge;
  }
}
