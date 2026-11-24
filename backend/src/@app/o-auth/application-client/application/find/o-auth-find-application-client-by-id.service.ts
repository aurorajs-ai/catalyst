/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application-client.module.yaml
 */
import { OAuthApplicationClient } from '@api/graphql.js';
import { OAuthDrizzleApplicationClientRepository } from '@app/o-auth/application-client/infrastructure/drizzle/o-auth-drizzle-application-client.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindApplicationClientByIdService {
  constructor(private readonly repository: OAuthDrizzleApplicationClientRepository) {}

  async main(
    applicationId: string,
    clientId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplicationClient> {
    const applicationClient = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        applicationId: applicationId,
        clientId: clientId,
      },
    });

    return applicationClient;
  }
}
