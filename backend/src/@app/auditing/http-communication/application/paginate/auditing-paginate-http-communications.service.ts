/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { AuditingHttpCommunication } from '@api/graphql.js';
import { AuditingDrizzleHttpCommunicationRepository } from '@app/auditing/http-communication/infrastructure/drizzle/auditing-drizzle-http-communication.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingPaginateHttpCommunicationsService {
  constructor(private readonly repository: AuditingDrizzleHttpCommunicationRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<AuditingHttpCommunication>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
