/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { OAuthPaginateApplicationsClientsService } from '@app/o-auth/application-client/application/paginate/o-auth-paginate-applications-clients.service.js';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthPaginateApplicationsClientsHandler {
  constructor(private readonly paginateService: OAuthPaginateApplicationsClientsService) {}

  @Format(OAuthApplicationClientFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
