/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerDrizzleTransitRepository } from '@app/biller/transit/infrastructure/drizzle/biller-drizzle-transit.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteTransitByIdService {
  constructor(private readonly repository: BillerDrizzleTransitRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const transit = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(transit.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
