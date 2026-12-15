/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDataChange } from '@api/graphql.js';
import { AuditingGetDataChangesService } from '@app/auditing/data-change/application/get/auditing-get-data-changes.service.js';
import { AuditingDataChangeFieldSchema } from '@app/auditing/data-change/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingGetDataChangesHandler {
  constructor(private readonly getService: AuditingGetDataChangesService) {}

  @Format(AuditingDataChangeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AuditingDataChange[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
