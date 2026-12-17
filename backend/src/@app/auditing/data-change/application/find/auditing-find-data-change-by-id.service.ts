/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDataChange } from '@api/graphql.js';
import { AuditingDrizzleDataChangeRepository } from '@app/auditing/data-change/infrastructure/drizzle/auditing-drizzle-data-change.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingFindDataChangeByIdService {
  constructor(private readonly repository: AuditingDrizzleDataChangeRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AuditingDataChange> {
    const dataChange = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return dataChange;
  }
}
