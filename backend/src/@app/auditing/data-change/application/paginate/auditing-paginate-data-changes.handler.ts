/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AuditingPaginateDataChangesService } from '@app/auditing/data-change/application/paginate/auditing-paginate-data-changes.service.js';
import { AuditingDataChangeFieldSchema } from '@app/auditing/data-change/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingPaginateDataChangesHandler {
  constructor(private readonly paginateService: AuditingPaginateDataChangesService) {}

  @Format(AuditingDataChangeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
