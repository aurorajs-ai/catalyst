/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { AuditingHttpCommunication } from '@api/graphql.js';
import { AuditingFindHttpCommunicationByIdService } from '@app/auditing/http-communication/application/find/auditing-find-http-communication-by-id.service.js';
import { AuditingHttpCommunicationFieldSchema } from '@app/auditing/http-communication/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AuditingFindHttpCommunicationByIdHandler {
  constructor(private readonly findByIdService: AuditingFindHttpCommunicationByIdService) {}

  @Format(AuditingHttpCommunicationFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AuditingHttpCommunication> {
    const httpCommunication = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!httpCommunication) {
      throw new NotFoundException(`AuditingHttpCommunication with id: ${id}, not found`);
    }

    return httpCommunication;
  }
}
