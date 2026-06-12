/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubApp, HubUpdateAppByIdInput } from '@api/graphql';
import { HubUpdateAppByIdHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.app.update')
export class HubUpdateAppByIdResolver {
  constructor(private readonly handler: HubUpdateAppByIdHandler) {}

  @Mutation('hubUpdateAppById')
  async main(
    @Args('payload') payload: HubUpdateAppByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<HubApp> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
