/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { HubApp, HubCreateAppInput } from '@api/graphql.js';
import { HubCreateAppHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.app.create')
export class HubCreateAppResolver {
  constructor(private readonly handler: HubCreateAppHandler) {}

  @Mutation('hubCreateApp')
  async main(
    @Args('payload') payload: HubCreateAppInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<HubApp> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
