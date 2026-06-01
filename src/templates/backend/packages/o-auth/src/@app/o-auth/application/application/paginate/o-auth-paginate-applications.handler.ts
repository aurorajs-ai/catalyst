/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { OAuthPaginateApplicationsService } from '@app/o-auth/application';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthPaginateApplicationsHandler {
  constructor(private readonly paginateService: OAuthPaginateApplicationsService) {}

  @Format(OAuthApplicationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
