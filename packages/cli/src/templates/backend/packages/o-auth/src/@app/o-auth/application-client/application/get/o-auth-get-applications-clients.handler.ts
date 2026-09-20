/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClient } from '@api/graphql.js';
import { OAuthGetApplicationsClientsService } from '@app/o-auth/application-client/application/get/o-auth-get-applications-clients.service.js';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthGetApplicationsClientsHandler {
  constructor(private readonly getService: OAuthGetApplicationsClientsService) {}

  @Format(OAuthApplicationClientFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplicationClient[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
