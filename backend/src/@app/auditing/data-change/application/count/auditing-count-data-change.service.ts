/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDrizzleDataChangeRepository } from '@app/auditing/data-change/infrastructure/drizzle/auditing-drizzle-data-change.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingCountDataChangeService {
  constructor(private readonly repository: AuditingDrizzleDataChangeRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.repository.count({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
