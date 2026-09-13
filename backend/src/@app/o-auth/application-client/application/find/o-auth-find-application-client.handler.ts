/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClient } from '@api/graphql';
import { OAuthFindApplicationClientService } from '@app/o-auth/application-client/application/find/o-auth-find-application-client.service';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindApplicationClientHandler {
  constructor(private readonly findService: OAuthFindApplicationClientService) {}

  @Format(OAuthApplicationClientFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplicationClient> {
    const applicationClient = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!applicationClient) {
      throw new NotFoundException(`OAuthApplicationClient not found`);
    }

    return applicationClient;
  }
}
