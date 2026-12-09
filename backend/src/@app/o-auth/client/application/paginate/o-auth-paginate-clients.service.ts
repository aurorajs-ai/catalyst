/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import { OAuthClient } from '@api/graphql.js';
import { OAuthDrizzleClientRepository } from '@app/o-auth/client/infrastructure/drizzle/o-auth-drizzle-client.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthPaginateClientsService {
  constructor(private readonly repository: OAuthDrizzleClientRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<OAuthClient>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
