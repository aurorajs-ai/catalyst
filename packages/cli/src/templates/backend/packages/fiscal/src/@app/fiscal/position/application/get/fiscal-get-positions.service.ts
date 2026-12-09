/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition } from '@api/graphql.js';
import { FiscalDrizzlePositionRepository } from '@app/fiscal/position/infrastructure/drizzle/fiscal-drizzle-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalGetPositionsService {
  constructor(private readonly repository: FiscalDrizzlePositionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalPosition[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
