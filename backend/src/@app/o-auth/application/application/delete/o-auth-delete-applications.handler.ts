/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { OAuthApplication } from '@api/graphql';
import {
  OAuthDeleteApplicationsService,
  OAuthGetApplicationsService,
} from '@app/o-auth/application';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain';
import { EmitEvent, Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthDeleteApplicationsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: OAuthDeleteApplicationsService,
    private readonly getService: OAuthGetApplicationsService,
  ) {}

  @EmitEvent('oAuth.application.deleted')
  @Format(OAuthApplicationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplication[]> {
    const applications = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return applications;
  }
}
