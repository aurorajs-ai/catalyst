/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDataChange } from '@api/graphql.js';
import { AuditingFindDataChangeService } from '@app/auditing/data-change/application/find/auditing-find-data-change.service.js';
import { AuditingDataChangeFieldSchema } from '@app/auditing/data-change/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AuditingFindDataChangeHandler {
  constructor(private readonly findService: AuditingFindDataChangeService) {}

  @Format(AuditingDataChangeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AuditingDataChange> {
    const dataChange = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!dataChange) {
      throw new NotFoundException(`AuditingDataChange not found`);
    }

    return dataChange;
  }
}
