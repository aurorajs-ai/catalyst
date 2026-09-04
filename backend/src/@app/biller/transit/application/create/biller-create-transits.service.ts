/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerCreateTransitInput } from '@api/graphql';
import { BillerDrizzleTransitRepository } from '@app/biller/transit/infrastructure/drizzle/biller-drizzle-transit.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerCreateTransitsService {
  constructor(private readonly repository: BillerDrizzleTransitRepository) {}

  async main(payload: BillerCreateTransitInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
