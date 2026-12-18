/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { AuditingHttpCommunication } from '@api/graphql.js';
import { AuditingFindHttpCommunicationService } from '@app/auditing/http-communication/application/find/auditing-find-http-communication.service.js';
import { AuditingHttpCommunicationFieldSchema } from '@app/auditing/http-communication/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AuditingFindHttpCommunicationHandler {
  constructor(private readonly findService: AuditingFindHttpCommunicationService) {}

  @Format(AuditingHttpCommunicationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AuditingHttpCommunication> {
    const httpCommunication = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!httpCommunication) {
      throw new NotFoundException(`AuditingHttpCommunication not found`);
    }

    return httpCommunication;
  }
}
