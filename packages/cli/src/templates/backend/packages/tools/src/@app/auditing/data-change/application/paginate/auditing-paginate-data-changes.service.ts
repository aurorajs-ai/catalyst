/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDataChange } from '@api/graphql.js';
import { AuditingDrizzleDataChangeRepository } from '@app/auditing/data-change/infrastructure/drizzle/auditing-drizzle-data-change.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingPaginateDataChangesService {
  constructor(private readonly repository: AuditingDrizzleDataChangeRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<AuditingDataChange>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
