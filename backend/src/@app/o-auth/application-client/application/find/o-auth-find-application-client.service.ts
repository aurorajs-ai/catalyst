/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClient } from '@api/graphql.js';
import { OAuthDrizzleApplicationClientRepository } from '@app/o-auth/application-client/infrastructure/drizzle/o-auth-drizzle-application-client.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindApplicationClientService {
  constructor(private readonly repository: OAuthDrizzleApplicationClientRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplicationClient> {
    const applicationClient = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return applicationClient;
  }
}
