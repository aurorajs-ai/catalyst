/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { AuditingHttpCommunication } from '@api/graphql.js';
import { AuditingDrizzleHttpCommunicationRepository } from '@app/auditing/http-communication/infrastructure/drizzle/auditing-drizzle-http-communication.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingFindHttpCommunicationByIdService {
  constructor(private readonly repository: AuditingDrizzleHttpCommunicationRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AuditingHttpCommunication> {
    const httpCommunication = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return httpCommunication;
  }
}
