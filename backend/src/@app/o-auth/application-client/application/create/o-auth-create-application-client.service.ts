/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application-client.module.yaml
 */
import { OAuthApplicationClient, OAuthCreateApplicationClientInput } from '@api/graphql.js';
import { OAuthDrizzleApplicationClientRepository } from '@app/o-auth/application-client/infrastructure/drizzle/o-auth-drizzle-application-client.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCreateApplicationClientService {
  constructor(private readonly repository: OAuthDrizzleApplicationClientRepository) {}

  async main(payload: OAuthCreateApplicationClientInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: OAuthApplicationClient) => ({
        where: {
          applicationId: { eq: aggregate.applicationId },
          clientId: { eq: aggregate.clientId },
        },
      }),
    });
  }
}
