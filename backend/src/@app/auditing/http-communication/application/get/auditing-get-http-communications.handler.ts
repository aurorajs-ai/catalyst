/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { AuditingHttpCommunication } from '@api/graphql.js';
import { AuditingGetHttpCommunicationsService } from '@app/auditing/http-communication/application/get/auditing-get-http-communications.service.js';
import { AuditingHttpCommunicationFieldSchema } from '@app/auditing/http-communication/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditingGetHttpCommunicationsHandler {
  constructor(private readonly getService: AuditingGetHttpCommunicationsService) {}

  @Format(AuditingHttpCommunicationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AuditingHttpCommunication[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
