/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { AuditingHttpCommunication } from '@api/graphql.js';
import { AuditingDrizzleHttpCommunicationRepository } from '@app/auditing/http-communication/infrastructure/drizzle/auditing-drizzle-http-communication.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingFindHttpCommunicationService {
  constructor(private readonly repository: AuditingDrizzleHttpCommunicationRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AuditingHttpCommunication> {
    const httpCommunication = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return httpCommunication;
  }
}
