/**
 * @aurora-catalyst-generated
 * @source cliter/fiscal/position.module.yaml
 */
import { FiscalCreatePositionInput } from '@api/graphql.js';
import { FiscalDrizzlePositionRepository } from '@app/fiscal/position/infrastructure/drizzle/fiscal-drizzle-position.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalCreatePositionService {
  constructor(private readonly repository: FiscalDrizzlePositionRepository) {}

  async main(payload: FiscalCreatePositionInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
