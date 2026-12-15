/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDataChange } from '@api/graphql.js';
import { AuditingDrizzleDataChangeRepository } from '@app/auditing/data-change/infrastructure/drizzle/auditing-drizzle-data-change.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingGetDataChangesService {
  constructor(private readonly repository: AuditingDrizzleDataChangeRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AuditingDataChange[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
