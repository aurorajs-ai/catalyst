/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClient } from '@api/graphql';
import { OAuthDeleteApplicationClientByIdService } from '@app/o-auth/application-client/application/delete/o-auth-delete-application-client-by-id.service';
import { OAuthFindApplicationClientByIdService } from '@app/o-auth/application-client/application/find/o-auth-find-application-client-by-id.service';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthDeleteApplicationClientByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: OAuthDeleteApplicationClientByIdService,
    private readonly findByIdService: OAuthFindApplicationClientByIdService,
  ) {}

  @EmitEvent('oAuth.applicationClient.deleted')
  @Format(OAuthApplicationClientFieldSchema)
  async main(
    applicationId: string,
    clientId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplicationClient> {
    const applicationClient = await this.findByIdService.main(
      applicationId,
      clientId,
      constraint,
      handlerMeta,
    );

    if (!applicationClient) {
      throw new NotFoundException(
        `OAuthApplicationClient with applicationId: ${applicationId}, clientId: ${clientId}, not found`,
      );
    }

    await this.deleteByIdService.main(applicationId, clientId, constraint, handlerMeta);

    return applicationClient;
  }
}
