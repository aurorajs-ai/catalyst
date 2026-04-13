/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { OAuthCreateApplicationInput } from '@api/graphql';
import { OAuthCreateApplicationsService } from '@app/o-auth/application';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthCreateApplicationsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: OAuthCreateApplicationsService,
  ) {}

  @EmitEvent('oAuth.application.created', { returnInputPayload: true })
  @ApplySchema(OAuthApplicationFieldSchema)
  async main(payload: OAuthCreateApplicationInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
