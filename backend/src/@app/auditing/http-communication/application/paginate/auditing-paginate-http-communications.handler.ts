/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AuditingPaginateHttpCommunicationsService } from '@app/auditing/http-communication/application/paginate/auditing-paginate-http-communications.service.js';
import { AuditingHttpCommunicationFieldSchema } from '@app/auditing/http-communication/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingPaginateHttpCommunicationsHandler {
  constructor(private readonly paginateService: AuditingPaginateHttpCommunicationsService) {}

  @Format(AuditingHttpCommunicationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
