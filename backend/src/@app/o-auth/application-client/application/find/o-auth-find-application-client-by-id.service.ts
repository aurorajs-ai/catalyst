/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClient } from '@api/graphql';
import { OAuthSequelizeApplicationClientRepository } from '@app/o-auth/application-client';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindApplicationClientByIdService {
  constructor(private readonly repository: OAuthSequelizeApplicationClientRepository) {}

  async main(
    applicationId: string,
    clientId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplicationClient> {
    return await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        applicationId: applicationId,
        clientId: clientId,
      },
    });
  }
}
