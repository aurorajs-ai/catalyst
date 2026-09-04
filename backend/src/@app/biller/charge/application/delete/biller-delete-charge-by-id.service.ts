/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerDrizzleChargeRepository } from '@app/biller/charge/infrastructure/drizzle/biller-drizzle-charge.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteChargeByIdService {
  constructor(private readonly repository: BillerDrizzleChargeRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const charge = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(charge.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
