/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import { OAuthClient, OAuthCreateClientInput } from '@api/graphql.js';
import { OAuthCreateClientHandler } from '@app/o-auth/client/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.client.create')
export class OAuthCreateClientResolver {
  constructor(private readonly handler: OAuthCreateClientHandler) {}

  @Mutation('oAuthCreateClient')
  async main(
    @Args('payload') payload: OAuthCreateClientInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<OAuthClient> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
