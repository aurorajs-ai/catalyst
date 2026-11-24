/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { HubApp, HubUpdateAppByIdInput } from '@api/graphql.js';
import { HubUpdateAppByIdHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
