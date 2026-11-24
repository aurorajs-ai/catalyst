/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthApplication, OAuthCreateApplicationInput } from '@api/graphql.js';
import { OAuthCreateApplicationHandler } from '@app/o-auth/application/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.application.create')
export class OAuthCreateApplicationResolver {
  constructor(private readonly handler: OAuthCreateApplicationHandler) {}

  @Mutation('oAuthCreateApplication')
  async main(
    @Args('payload') payload: OAuthCreateApplicationInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<OAuthApplication> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
